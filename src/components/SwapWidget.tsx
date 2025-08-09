import React, { useState } from 'react';
import { useCurrentAccount, useCurrentWallet } from '@mysten/dapp-kit';
import { useSwap } from '../hooks/useSwap';
import { OneClickSwapService } from '../services/oneClickService';
import type { TokenResponse } from '@defuse-protocol/one-click-sdk-typescript';
import './SwapWidget.css';

interface TokenSelectorProps {
  tokens: TokenResponse[];
  selectedToken: TokenResponse | null;
  onTokenSelect: (token: TokenResponse) => void;
  label: string;
  disabled?: boolean;
}

const TokenSelector: React.FC<TokenSelectorProps> = ({
  tokens,
  selectedToken,
  onTokenSelect,
  label,
  disabled = false,
}) => {
  return (
    <div className="token-selector">
      <label className="token-selector-label">{label}</label>
      <select
        className="token-selector-dropdown"
        value={selectedToken?.assetId || ''}
        onChange={(e) => {
          const token = tokens.find(t => t.assetId === e.target.value);
          if (token) onTokenSelect(token);
        }}
        disabled={disabled}
      >
        <option value="">Select a token</option>
        {tokens.map((token) => (
          <option key={token.assetId} value={token.assetId}>
            {token.symbol} ({token.blockchain})
          </option>
        ))}
      </select>
      {selectedToken && (
        <div className="token-info">
          <span className="token-symbol">{selectedToken.symbol}</span>
          <span className="token-blockchain">{selectedToken.blockchain}</span>
          {selectedToken.price && (
            <span className="token-price">${selectedToken.price}</span>
          )}
        </div>
      )}
    </div>
  );
};

interface AddressInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  required?: boolean;
}

const AddressInput: React.FC<AddressInputProps> = ({
  label,
  value,
  onChange,
  placeholder,
  required = false,
}) => {
  return (
    <div className="address-input">
      <label className="address-input-label">{label}</label>
      <input
        type="text"
        className="address-input-field"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
      />
    </div>
  );
};

export const SwapWidget: React.FC = () => {
  const currentAccount = useCurrentAccount();
  const { currentWallet } = useCurrentWallet();
  
  const {
    tokens,
    suiTokens,
    otherTokens,
    selectedSuiToken,
    selectedDestinationToken,
    amount,
    quote,
    isLoadingTokens,
    isLoadingQuote,
    error,
    executionStatus,
    walletAddress,
    isWalletConnected,
    loadTokens,
    setSelectedSuiToken,
    setSelectedDestinationToken,
    setAmount,
    getQuote,
    executeSwap,
    checkExecutionStatus,
    clearError,
    reset,
    getRefundAddress,
  } = useSwap();

  const [refundAddress, setRefundAddress] = useState('');
  const [recipientAddress, setRecipientAddress] = useState('');
  const [showQuote, setShowQuote] = useState(false);

  // Auto-fill refund address when wallet is connected
  React.useEffect(() => {
    if (isWalletConnected && walletAddress) {
      setRefundAddress(walletAddress);
    }
  }, [isWalletConnected, walletAddress]);

  const handleGetQuote = async () => {
    if (!refundAddress || !recipientAddress) {
      alert('Please provide both refund and recipient addresses');
      return;
    }
    
    await getQuote(refundAddress, recipientAddress);
    setShowQuote(true);
  };

  const canGetQuote = isWalletConnected && selectedSuiToken && selectedDestinationToken && amount && refundAddress && recipientAddress;

  if (isLoadingTokens) {
    return (
      <div className="swap-widget loading">
        <div className="loading-spinner"></div>
        <p>Loading available tokens...</p>
        <div style={{ marginTop: '20px', padding: '10px', background: 'rgba(255,255,255,0.1)', borderRadius: '8px', fontSize: '12px' }}>
          <p>Debug Info:</p>
          <p>Total tokens: {(suiTokens?.length || 0) + (otherTokens?.length || 0)}</p>
          <p>SUI tokens: {suiTokens?.length || 0}</p>
          <p>Other tokens: {otherTokens?.length || 0}</p>
          {error && <p style={{ color: '#ff6b6b' }}>Error: {error}</p>}
        </div>
      </div>
    );
  }

  // Network warning component
  const NetworkWarning = () => {
    if (!currentWallet || !currentAccount) return null;
    
    return (
      <div className="network-warning" style={{
        background: '#fff3cd',
        border: '1px solid #ffeaa7',
        borderRadius: '8px',
        padding: '12px',
        margin: '10px 0',
        color: '#856404'
      }}>
        <div style={{ fontWeight: 'bold', marginBottom: '8px' }}>🌐 Network Configuration</div>
        <div style={{ fontSize: '14px', lineHeight: '1.4', marginBottom: '8px' }}>
          This app is configured for <strong>Sui Testnet</strong>. If your wallet shows a mainnet/testnet mismatch warning, 
          please switch to Testnet in your wallet.
        </div>
        <div style={{ fontSize: '13px', marginBottom: '8px' }}>
          <strong>How to switch to Testnet:</strong>
        </div>
        <ul style={{ fontSize: '12px', margin: '0', paddingLeft: '16px', lineHeight: '1.4' }}>
          <li>Open your Sui wallet (Sui Wallet, Suiet, etc.)</li>
          <li>Look for a network selector (usually in settings or header)</li>
          <li>Select "Testnet" instead of "Mainnet"</li>
          <li>Refresh this page after switching</li>
        </ul>
        <div style={{ fontSize: '11px', marginTop: '8px', opacity: 0.7, fontStyle: 'italic' }}>
          Note: Testnet transactions use test tokens and don't cost real money.
        </div>
      </div>
    );
  };

  return (
    <div className="swap-widget">
      <div className="swap-header">
        <h2>SUI Cross-Chain Swap</h2>
        <p>Swap SUI tokens to other blockchains using NEAR intents</p>
        
        <NetworkWarning />
        {isWalletConnected ? (
          <div className="wallet-status connected">
            <span className="wallet-indicator">🟢</span>
            <span className="wallet-address">
              Wallet: {walletAddress?.slice(0, 6)}...{walletAddress?.slice(-4)}
            </span>
            <div style={{ fontSize: '12px', marginTop: '4px', opacity: 0.8 }}>
              App Network: <strong>Testnet</strong>
            </div>
          </div>
        ) : (
          <div className="wallet-status disconnected">
            <span className="wallet-indicator">🔴</span>
            <span>Please connect your SUI wallet to continue</span>
            <div style={{ fontSize: '12px', marginTop: '4px', opacity: 0.8 }}>
              App Network: <strong>Testnet</strong>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="error-message">
          <span>{error}</span>
          <button onClick={clearError} className="error-close">×</button>
        </div>
      )}

      <div className="swap-form">
        {/* From Token (SUI) */}
        <div className="swap-section">
          <h3>From (SUI Network)</h3>
          <TokenSelector
            tokens={suiTokens}
            selectedToken={selectedSuiToken}
            onTokenSelect={setSelectedSuiToken}
            label="Select SUI Token"
            disabled={isLoadingTokens || !isWalletConnected}
          />
          
          <div className="amount-input">
            <label className="amount-label">Amount</label>
            <input
              type="number"
              className="amount-field"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.0"
              min="0"
              step="any"
              disabled={!isWalletConnected}
            />
          </div>
        </div>

        {/* Swap Arrow */}
        <div className="swap-arrow">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path d="M7 14L12 19L17 14M12 5V19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>

        {/* To Token (Other Chains) */}
        <div className="swap-section">
          <h3>To (Other Networks)</h3>
          <TokenSelector
            tokens={otherTokens}
            selectedToken={selectedDestinationToken}
            onTokenSelect={setSelectedDestinationToken}
            label="Select Destination Token"
            disabled={isLoadingTokens || !isWalletConnected}
          />
        </div>

        {/* Address Inputs */}
        <div className="address-section">
          <h3>Addresses</h3>
          <AddressInput
            label="Refund Address (SUI)"
            value={refundAddress}
            onChange={setRefundAddress}
            placeholder="Enter your SUI address for refunds"
            required
          />
          <AddressInput
            label="Recipient Address"
            value={recipientAddress}
            onChange={setRecipientAddress}
            placeholder="Enter destination address"
            required
          />
        </div>

        {/* Get Quote Button */}
        <button
          className="get-quote-btn"
          onClick={handleGetQuote}
          disabled={!canGetQuote || isLoadingQuote}
        >
          {isLoadingQuote ? 'Getting Quote...' : 'Get Quote'}
        </button>
        
        {/* Test Quote Button for debugging */}
        <button
          className="get-quote-btn"
          onClick={async () => {
            try {
              console.log('Testing quote with known SUI token...');
              const testParams = {
                originAsset: 'nep141:sui.omft.near', // Use the working SUI token asset ID
                destinationAsset: 'nep141:usdc.omft.near',
                amount: '1000000000', // 1 SUI in smallest units (9 decimals)
                refundTo: '0x2527D02599Ba641c19FEa793cD0F167589a0f10D',
                recipient: '0x2527D02599Ba641c19FEa793cD0F167589a0f10D',
                dry: false // Get actual deposit address
              };
              console.log('Test params:', testParams);
              const result = await OneClickSwapService.getSwapQuote(testParams);
              console.log('Test quote result:', result);
            } catch (error) {
              console.error('Test quote error:', error);
            }
          }}
          style={{ marginTop: '10px', background: '#ff6b6b' }}
        >
          Test Quote (Debug)
        </button>

        {/* Quote Display */}
        {showQuote && quote && (
          <div className="quote-section">
            <h3>Quote Details</h3>
            <div className="quote-info">
              {quote.estimatedOutput && (
                <div className="quote-item">
                  <span className="quote-label">Estimated Output:</span>
                  <span className="quote-value">{quote.estimatedOutput}</span>
                </div>
              )}
              {quote.priceImpact && (
                <div className="quote-item">
                  <span className="quote-label">Price Impact:</span>
                  <span className="quote-value">{quote.priceImpact}%</span>
                </div>
              )}
              {quote.depositAddress && (
                <div className="quote-item">
                  <span className="quote-label">Deposit Address:</span>
                  <span className="quote-value deposit-address">{quote.depositAddress}</span>
                </div>
              )}
            </div>
            
            <div className="swap-instructions">
              <h4>Ready to Execute Swap:</h4>
              <p>Click the button below to send {amount} {selectedSuiToken?.symbol} to the deposit address and complete the swap.</p>
              
              {quote.depositAddress && (
                <div className="swap-actions">
                  <button
                    onClick={async () => {
                       try {
                         console.log('Executing swap...');
                         await executeSwap();
                       } catch (error) {
                         console.error('Error executing swap:', error);
                       }
                     }}
                    style={{ 
                      marginTop: '10px', 
                      background: '#2196F3', 
                      padding: '12px 24px',
                      fontSize: '16px',
                      fontWeight: 'bold'
                    }}
                    disabled={!isWalletConnected}
                  >
                    {isWalletConnected ? 'Execute Swap' : 'Connect Wallet to Execute'}
                  </button>
                  
                  <button
                    onClick={async () => {
                       try {
                         if (quote.depositAddress) {
                           console.log('Checking swap status for deposit address:', quote.depositAddress);
                           await checkExecutionStatus(quote.depositAddress);
                         }
                       } catch (error) {
                         console.error('Error checking status:', error);
                       }
                     }}
                    style={{ marginTop: '10px', marginLeft: '10px', background: '#4CAF50' }}
                  >
                    Check Swap Status
                  </button>
                 </div>
               )}
               
               {executionStatus && (
                 <div className="execution-status">
                   <h4>Swap Status:</h4>
                   <pre>{JSON.stringify(executionStatus, null, 2)}</pre>
                 </div>
               )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};