# ITGenie Client for Linux

## Installation

1. Extract the archive:
   ```bash
   tar -xzvf itgenie-client-linux.tar.gz
   ```

2. Make executable (if needed):
   ```bash
   chmod +x itgenie-client
   ```

3. Run:
   ```bash
   ./itgenie-client
   ```

## Requirements

- Linux (Ubuntu, Debian, Fedora, CentOS, etc.)
- curl
- jq (will try to install automatically)

## First Run

On first run, you'll be prompted to:
1. Enter the ITGenie Admin Server URL
2. Login with your employee credentials

## Features

- **AI Chat**: Get instant IT support powered by GPT-5.2
- **System Analysis**: Automatic system diagnostics for performance issues
- **Support Tickets**: Create and track support tickets
- **Multilingual**: Supports multiple languages

## Commands

In chat mode:
- `exit` - Exit the chat
- `system` - Check system status
- `clear` - Clear screen
- `help` - Show commands

## Configuration

Config is stored in `~/.itgenie/`:
- `config.json` - Server URL
- `token` - Authentication token

## Support

Contact your IT administrator for server URL and login credentials.
