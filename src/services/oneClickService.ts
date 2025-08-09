import {
  OneClickService,
  OpenAPI,
  QuoteRequest,
  TokenResponse,
  ApiError,
} from '@defuse-protocol/one-click-sdk-typescript';

// Configure the SDK
OpenAPI.BASE = 'https://1click.chaindefuser.com';

// JWT Token - In a real app, this would come from your authentication system
const JWT_TOKEN = import.meta.env.VITE_JWT_TOKEN;

// Only set token if it's provided and not the placeholder
if (JWT_TOKEN && JWT_TOKEN !== 'YOUR_JWT_TOKEN' && JWT_TOKEN !== 'your_jwt_token_here') {
  OpenAPI.TOKEN = JWT_TOKEN;
}

export interface SwapQuoteParams {
  originAsset: string;
  destinationAsset: string;
  amount: string;
  refundTo: string;
  recipient: string;
  slippageTolerance?: number;
  dry?: boolean;
}

export interface SwapQuoteResult {
  quote: any;
  depositAddress?: string;
  estimatedOutput?: string;
  priceImpact?: number;
}

export class OneClickSwapService {
  /**
   * Check if JWT token is properly configured
   */
  static isAuthConfigured(): boolean {
    const token = import.meta.env.VITE_JWT_TOKEN;
    return !!(token && token !== 'YOUR_JWT_TOKEN' && token !== 'your_jwt_token_here');
  }

  /**
   * Get available tokens for swapping
   */
  static async getAvailableTokens(): Promise<TokenResponse[]> {
    try {
      return await OneClickService.getTokens();
    } catch (error) {
      console.error('Error fetching tokens:', error);
      throw error;
    }
  }

  /**
   * Get a quote for swapping tokens
   */
  static async getSwapQuote(params: SwapQuoteParams): Promise<SwapQuoteResult> {
    try {
      // Validate required parameters
      if (!params.originAsset || !params.destinationAsset || !params.amount || !params.refundTo || !params.recipient) {
        throw new Error('Missing required parameters for quote request');
      }

      // Validate amount is a valid number
      const numAmount = parseFloat(params.amount);
      if (isNaN(numAmount) || numAmount <= 0) {
        throw new Error('Invalid amount: must be a positive number');
      }

      const quoteRequest: QuoteRequest = {
        dry: params.dry ?? false, // Default to false to get deposit address
        swapType: QuoteRequest.swapType.EXACT_INPUT,
        slippageTolerance: params.slippageTolerance ?? 100, // 1%
        originAsset: params.originAsset,
        depositType: QuoteRequest.depositType.ORIGIN_CHAIN,
        destinationAsset: params.destinationAsset,
        amount: params.amount,
        refundTo: params.refundTo,
        refundType: QuoteRequest.refundType.ORIGIN_CHAIN,
        recipient: params.recipient,
        recipientType: QuoteRequest.recipientType.DESTINATION_CHAIN,
        deadline: new Date(Date.now() + 60 * 60 * 1000).toISOString(), // 1 hour from now
        quoteWaitingTimeMs: 3000,
      };

      console.log('Quote request:', JSON.stringify(quoteRequest, null, 2));
      const response = await OneClickService.getQuote(quoteRequest);
      
      return {
        quote: response.quote,
        depositAddress: response.quote?.depositAddress,
        estimatedOutput: response.quote?.amountOutFormatted,
        priceImpact: undefined, // Price impact not directly available in Quote
      };
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        throw new Error('API authentication required. Please set up your JWT token in the .env file. Copy .env.example to .env and add your token from the 1-Click API dashboard.');
      }
      if (error instanceof ApiError && error.status === 400) {
        console.error('Bad Request Error Details:', {
          status: error.status,
          message: error.message,
          body: error.body,
          url: error.url
        });
        throw new Error(`Invalid request data: ${error.message || 'Bad Request'}`);
      }
      console.error('Error getting swap quote:', error);
      throw error;
    }
  }

  /**
   * Submit a deposit transaction
   */
  static async submitDepositTransaction(depositAddress: string, txHash: string) {
    try {
      return await OneClickService.submitDepositTx({
        depositAddress,
        txHash,
      });
    } catch (error) {
      console.error('Error submitting deposit transaction:', error);
      throw error;
    }
  }

  /**
   * Check the execution status of a swap
   */
  static async getExecutionStatus(depositAddress: string) {
    try {
      return await OneClickService.getExecutionStatus(depositAddress);
    } catch (error) {
      console.error('Error getting execution status:', error);
      throw error;
    }
  }

  /**
   * Filter tokens by blockchain
   */
  static filterTokensByBlockchain(tokens: TokenResponse[], blockchain: string): TokenResponse[] {
    return tokens.filter(token => token.blockchain === blockchain);
  }

  /**
   * Find SUI tokens
   */
  static getSuiTokens(tokens: TokenResponse[]): TokenResponse[] {
    return this.filterTokensByBlockchain(tokens, 'sui');
  }

  /**
   * Get tokens for other chains (excluding SUI)
   */
  static getOtherChainTokens(tokens: TokenResponse[]): TokenResponse[] {
    return tokens.filter(token => token.blockchain !== 'sui');
  }

  /**
   * Test API connectivity and authentication
   */
  static async testApiConnection(): Promise<void> {
    try {
      console.log('Testing API connection...');
      console.log('API Base URL:', OpenAPI.BASE);
      console.log('JWT Token configured:', !!OpenAPI.TOKEN);
      console.log('JWT Token preview:', OpenAPI.TOKEN ? String(OpenAPI.TOKEN).substring(0, 20) + '...' : 'Not set');
      
      const tokens = await OneClickService.getTokens();
      console.log('API test successful. Tokens received:', tokens.length);
    } catch (error) {
      console.error('API test failed:', error);
      if (error instanceof ApiError) {
        console.error('API Error details:', {
          status: error.status,
          message: error.message,
          body: error.body,
          url: error.url
        });
      }
      throw error;
    }
  }
}

export { ApiError };