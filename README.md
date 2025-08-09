# SUI Cross-Chain Swap Application

A modern React application for swapping SUI tokens to other blockchains using the 1-Click API and NEAR intents. Built with React, Vite, and TypeScript.

## Features

- 🔄 **Cross-Chain Swaps**: Swap from SUI to 19+ different blockchains
- 🚀 **1-Click API Integration**: Powered by the Defuse Protocol's 1-Click API
- 🎯 **NEAR Intents**: Utilizes NEAR's intent-based architecture for seamless swaps
- 💎 **Modern UI**: Beautiful, responsive interface with gradient backgrounds
- ⚡ **Real-time Quotes**: Get live swap quotes with price impact calculations
- 🔐 **Secure**: JWT-based authentication with the 1-Click API
- 📱 **Mobile Friendly**: Responsive design that works on all devices

## Supported Blockchains

The application supports swapping from SUI to tokens on:
- Ethereum
- Bitcoin
- Solana
- Polygon
- Arbitrum
- Optimism
- Base
- And many more...

## Prerequisites

- Node.js >= 16
- npm, yarn, or pnpm
- JWT token from the 1-Click API (for production use)

## Installation

1. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd sui-swap-app
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure environment variables**:
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` and add your JWT token:
   ```
   VITE_JWT_TOKEN=your_jwt_token_here
   ```

4. **Start the development server**:
   ```bash
   npm run dev
   ```

5. **Open your browser** and navigate to `http://localhost:5173`

## Usage

### Getting a Swap Quote

1. **Select Source Token**: Choose a SUI-based token from the dropdown
2. **Enter Amount**: Specify how much you want to swap
3. **Select Destination**: Choose the target token on another blockchain
4. **Provide Addresses**:
   - **Refund Address**: Your SUI address (for refunds if needed)
   - **Recipient Address**: Destination address on the target blockchain
5. **Get Quote**: Click "Get Quote" to see swap details

### Executing a Swap

After getting a quote:
1. **Review Details**: Check the estimated output and price impact
2. **Send Tokens**: Transfer the specified amount to the provided deposit address
3. **Wait for Completion**: The cross-chain swap will be processed automatically
4. **Receive Tokens**: Tokens will arrive at your specified recipient address

## Project Structure

```
src/
├── components/
│   ├── SwapWidget.tsx      # Main swap interface component
│   └── SwapWidget.css      # Styles for the swap widget
├── hooks/
│   └── useSwap.ts          # React hook for swap state management
├── services/
│   └── oneClickService.ts  # 1-Click API integration service
├── App.tsx                 # Main application component
├── App.css                 # Global application styles
└── main.tsx               # Application entry point
```

## API Integration

The application integrates with the [1-Click API](https://1click.chaindefuser.com) for:

- **Token Discovery**: Fetching available tokens across all supported chains
- **Quote Generation**: Getting real-time swap quotes with pricing
- **Swap Execution**: Submitting and tracking cross-chain transactions
- **Status Monitoring**: Checking the progress of ongoing swaps

## Key Components

### SwapWidget
The main user interface component that handles:
- Token selection for source and destination
- Amount input and validation
- Address collection (refund and recipient)
- Quote display and swap execution

### useSwap Hook
A custom React hook that manages:
- Token loading and filtering
- Swap state management
- API calls to the 1-Click service
- Error handling and loading states

### OneClickSwapService
A service class that provides:
- Wrapper methods for 1-Click API calls
- Token filtering utilities
- Error handling and response parsing
- JWT authentication management

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `VITE_JWT_TOKEN` | JWT token for 1-Click API authentication | Yes (for production) |
| `VITE_API_BASE_URL` | Base URL for the 1-Click API | No (defaults to official API) |

## Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

### Building for Production

```bash
npm run build
```

The built files will be in the `dist/` directory.

## Authentication

The application uses JWT tokens for authenticating with the 1-Click API. For development, you can:

1. **Get a JWT token** from the 1-Click API dashboard
2. **Add it to your `.env` file** as `VITE_JWT_TOKEN`
3. **For testing**, the app will work with demo data if no token is provided

## Error Handling

The application includes comprehensive error handling for:
- Network connectivity issues
- Invalid JWT tokens
- API rate limiting
- Invalid addresses or amounts
- Failed transactions

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

For issues related to:
- **Application bugs**: Open an issue in this repository
- **1-Click API**: Check the [official documentation](https://docs.defuse.org)
- **NEAR intents**: Visit the [NEAR documentation](https://docs.near.org)

## Acknowledgments

- [Defuse Protocol](https://defuse.org) for the 1-Click API
- [NEAR Protocol](https://near.org) for the intent-based architecture
- [SUI Network](https://sui.io) for the source blockchain support
