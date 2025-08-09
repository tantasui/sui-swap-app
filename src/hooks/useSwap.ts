import { useState, useEffect, useCallback } from 'react';
import { useCurrentAccount, useSignAndExecuteTransaction } from '@mysten/dapp-kit';
import { Transaction } from '@mysten/sui/transactions';
import { OneClickSwapService } from '../services/oneClickService';
import type { SwapQuoteParams, SwapQuoteResult } from '../services/oneClickService';
import type { TokenResponse } from '@defuse-protocol/one-click-sdk-typescript';

export interface SwapState {
  tokens: TokenResponse[];
  suiTokens: TokenResponse[];
  otherTokens: TokenResponse[];
  selectedSuiToken: TokenResponse | null;
  selectedDestinationToken: TokenResponse | null;
  amount: string;
  quote: SwapQuoteResult | null;
  isLoadingTokens: boolean;
  isLoadingQuote: boolean;
  error: string | null;
  executionStatus: any;
  walletAddress: string | null;
  isWalletConnected: boolean;
}

export interface SwapActions {
  loadTokens: () => Promise<void>;
  setSelectedSuiToken: (token: TokenResponse | null) => void;
  setSelectedDestinationToken: (token: TokenResponse | null) => void;
  setAmount: (amount: string) => void;
  getQuote: (refundTo: string, recipient: string) => Promise<void>;
  executeSwap: () => Promise<void>;
  submitSwap: (txHash: string) => Promise<void>;
  checkExecutionStatus: (depositAddress: string) => Promise<void>;
  clearError: () => void;
  reset: () => void;
  getRefundAddress: () => string;
}

const initialState: SwapState = {
  tokens: [],
  suiTokens: [],
  otherTokens: [],
  selectedSuiToken: null,
  selectedDestinationToken: null,
  amount: '',
  quote: null,
  isLoadingTokens: false,
  isLoadingQuote: false,
  error: null,
  executionStatus: null,
  walletAddress: null,
  isWalletConnected: false,
};

export const useSwap = (): SwapState & SwapActions => {
  const [state, setState] = useState<SwapState>(initialState);
  const currentAccount = useCurrentAccount();
  const { mutate: signAndExecuteTransaction } = useSignAndExecuteTransaction();

  // Update wallet state when account changes
  useEffect(() => {
    setState(prev => ({
      ...prev,
      walletAddress: currentAccount?.address || null,
      isWalletConnected: !!currentAccount,
    }));
  }, [currentAccount]);

  // Auto-fill refund address when wallet is connected
  const getRefundAddress = useCallback(() => {
    return currentAccount?.address || '';
  }, [currentAccount]);

  const loadTokens = useCallback(async () => {
    setState(prev => ({ ...prev, isLoadingTokens: true, error: null }));
    
    try {
      // Test API connection first
      await OneClickSwapService.testApiConnection();
      
      const tokens = await OneClickSwapService.getAvailableTokens();
      console.log('All tokens loaded:', tokens.length);
      console.log('Sample tokens:', tokens.slice(0, 3).map(t => ({ assetId: t.assetId, symbol: t.symbol, blockchain: t.blockchain })));
      
      const suiTokens = OneClickSwapService.getSuiTokens(tokens);
      const otherTokens = OneClickSwapService.getOtherChainTokens(tokens);
      console.log('SUI tokens:', suiTokens.length, suiTokens.map(t => ({ assetId: t.assetId, symbol: t.symbol })));
      console.log('Other tokens:', otherTokens.length);
      
      // Log unique blockchains to see what's available
      const blockchains = [...new Set(tokens.map(t => t.blockchain))];
      console.log('Available blockchains:', blockchains);
      
      setState(prev => ({
        ...prev,
        tokens,
        suiTokens,
        otherTokens,
        selectedSuiToken: suiTokens[0] || null,
        selectedDestinationToken: otherTokens[0] || null,
        isLoadingTokens: false,
      }));
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to load tokens',
        isLoadingTokens: false,
      }));
    }
  }, []);

  const setSelectedSuiToken = useCallback((token: TokenResponse | null) => {
    setState(prev => ({ ...prev, selectedSuiToken: token, quote: null }));
  }, []);

  const setSelectedDestinationToken = useCallback((token: TokenResponse | null) => {
    setState(prev => ({ ...prev, selectedDestinationToken: token, quote: null }));
  }, []);

  const setAmount = useCallback((amount: string) => {
    setState(prev => ({ ...prev, amount, quote: null }));
  }, []);

  const getQuote = useCallback(async (refundTo: string, recipient: string) => {
    const { selectedSuiToken, selectedDestinationToken, amount } = state;
    
    if (!selectedSuiToken || !selectedDestinationToken || !amount || !refundTo || !recipient) {
      setState(prev => ({ ...prev, error: 'Missing required parameters for quote' }));
      return;
    }

    // Check if authentication is configured
    if (!OneClickSwapService.isAuthConfigured()) {
      setState(prev => ({ 
        ...prev, 
        error: 'API authentication not configured. Please copy .env.example to .env and add your JWT token from the 1-Click API dashboard.' 
      }));
      return;
    }

    setState(prev => ({ ...prev, isLoadingQuote: true, error: null }));

    try {
      // Convert amount to smallest units based on token decimals
      const amountInSmallestUnits = (parseFloat(amount) * Math.pow(10, selectedSuiToken.decimals)).toString();
      
      const quoteParams: SwapQuoteParams = {
        originAsset: selectedSuiToken.assetId,
        destinationAsset: selectedDestinationToken.assetId,
        amount: amountInSmallestUnits,
        refundTo,
        recipient,
        slippageTolerance: 100, // 1%
        dry: false, // Get actual deposit address for swap
      };
      
      console.log('Quote params:', quoteParams);

      const quote = await OneClickSwapService.getSwapQuote(quoteParams);
      
      setState(prev => ({
        ...prev,
        quote,
        isLoadingQuote: false,
      }));
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to get quote',
        isLoadingQuote: false,
      }));
    }
  }, [state]);

  const executeSwap = useCallback(async () => {
    const { quote, selectedSuiToken, amount } = state;
    
    if (!quote?.depositAddress || !selectedSuiToken || !amount || !currentAccount) {
      setState(prev => ({ ...prev, error: 'Missing required data for swap execution' }));
      return;
    }

    try {
      // Convert amount to smallest units (MIST for SUI)
      const amountInMist = Math.floor(parseFloat(amount) * Math.pow(10, selectedSuiToken.decimals));
      
      // Create SUI transaction
      const tx = new Transaction();
      tx.setSender(currentAccount.address);
      
      // For SUI native token, use splitCoins and transferObjects
      if (selectedSuiToken.assetId === 'sui:0x2::sui::SUI' || selectedSuiToken.symbol === 'SUI') {
        const [coin] = tx.splitCoins(tx.gas, [amountInMist]);
        tx.transferObjects([coin], quote.depositAddress);
      } else {
        // For other SUI tokens, we would need to handle differently
        // This is a simplified implementation for SUI native token
        setState(prev => ({ ...prev, error: 'Only SUI native token transfers are currently supported' }));
        return;
      }
      
      // Sign and execute transaction
       signAndExecuteTransaction(
         {
           transaction: tx,
         },
         {
           onSuccess: async (result) => {
             console.log('Transaction successful:', result);
             const txHash = result.digest;
             
             // Submit the transaction hash to the 1-Click API
             try {
               if (quote?.depositAddress) {
                 await OneClickSwapService.submitDepositTransaction(quote.depositAddress, txHash);
                 console.log('Swap submitted successfully with tx hash:', txHash);
                 
                 // Check execution status
                 const status = await OneClickSwapService.getExecutionStatus(quote.depositAddress);
                 setState(prev => ({ ...prev, executionStatus: status }));
               }
             } catch (error) {
               console.error('Error submitting swap or checking status:', error);
               setState(prev => ({
                 ...prev,
                 error: error instanceof Error ? error.message : 'Failed to submit swap',
               }));
             }
           },
           onError: (error) => {
             console.error('Transaction failed:', error);
             setState(prev => ({
               ...prev,
               error: error instanceof Error ? error.message : 'Transaction failed',
             }));
           },
         }
       );
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to execute swap',
      }));
    }
  }, [state, currentAccount, signAndExecuteTransaction]);

  const submitSwap = useCallback(async (txHash: string) => {
    const { quote } = state;
    
    if (!quote?.depositAddress) {
      setState(prev => ({ ...prev, error: 'No deposit address available' }));
      return;
    }

    try {
      await OneClickSwapService.submitDepositTransaction(quote.depositAddress, txHash);
      console.log('Swap submitted successfully with tx hash:', txHash);
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to submit swap',
      }));
    }
  }, [state]);

  const checkExecutionStatus = useCallback(async (depositAddress: string) => {
    try {
      const status = await OneClickSwapService.getExecutionStatus(depositAddress);
      setState(prev => ({ ...prev, executionStatus: status }));
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to check execution status',
      }));
    }
  }, []);

  const clearError = useCallback(() => {
    setState(prev => ({ ...prev, error: null }));
  }, []);

  const reset = useCallback(() => {
    setState(initialState);
  }, []);

  // Load tokens on mount
  useEffect(() => {
    loadTokens();
  }, [loadTokens]);

  return {
    ...state,
    loadTokens,
    setSelectedSuiToken,
    setSelectedDestinationToken,
    setAmount,
    getQuote,
    executeSwap,
    submitSwap,
    checkExecutionStatus,
    clearError,
    reset,
    getRefundAddress,
  };
};