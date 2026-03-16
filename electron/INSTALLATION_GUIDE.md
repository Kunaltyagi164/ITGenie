# ITGenie Desktop Application - Build & Installation Guide

## Overview

ITGenie is an AI-powered IT Support Copilot that runs as a desktop application. This guide covers building and installing the application on Windows and Linux.

---

## Prerequisites

### For Building (Development Machine)

1. **Node.js** (v18 or higher)
   - Download: https://nodejs.org/
   - Verify: `node --version`

2. **Python** (v3.9 or higher)
   - Download: https://www.python.org/downloads/
   - Verify: `python --version` or `python3 --version`

3. **Git** (optional, for cloning repository)
   - Download: https://git-scm.com/

### For Running (End User)

- Windows 10/11 (64-bit) or
- Linux (Ubuntu 20.04+ or similar)

---

## Building the Application

### Step 1: Prepare the Project

```bash
# Clone or download the project
cd /path/to/project

# Navigate to the electron directory
cd electron

# Copy the electron package.json
cp package.electron.json ../frontend/package.json

# Install frontend dependencies
cd ../frontend
npm install
```

### Step 2: Install Backend Dependencies

```bash
cd ../backend
pip install -r requirements.txt
```

### Step 3: Configure Environment

Create `.env` file in the backend directory with your settings:

```env
MONGO_URL=mongodb://localhost:27017
DB_NAME=itgenie
JWT_SECRET_KEY=your-secret-key
# Add any other required environment variables
```

### Step 4: Build the Application

#### For Windows (.exe):
```bash
cd ../frontend
npm run electron:build:win
```

The installer will be created in `frontend/dist/` as:
- `ITGenie-Setup-1.0.0.exe` (Installer)
- `ITGenie-1.0.0-portable.exe` (Portable version)

#### For Linux:
```bash
cd ../frontend
npm run electron:build:linux
```

The packages will be created in `frontend/dist/` as:
- `ITGenie-1.0.0.AppImage` (Portable)
- `ITGenie-1.0.0.deb` (Debian/Ubuntu package)

#### For Both Platforms:
```bash
npm run electron:build:all
```

---

## Installation Instructions

### Windows Installation

#### Option 1: Using the Installer (Recommended)

1. Download `ITGenie-Setup-1.0.0.exe`
2. Double-click to run the installer
3. Follow the installation wizard:
   - Accept the license agreement
   - Choose installation directory (default: `C:\Program Files\ITGenie`)
   - Select Start Menu folder
   - Choose whether to create desktop shortcut
4. Click "Install"
5. Launch ITGenie from Start Menu or desktop shortcut

#### Option 2: Portable Version

1. Download `ITGenie-1.0.0-portable.exe`
2. Move to desired location
3. Double-click to run (no installation needed)

#### Windows Troubleshooting

- **"Windows protected your PC" warning**: Click "More info" → "Run anyway"
- **Missing VCRUNTIME**: Install [Visual C++ Redistributable](https://aka.ms/vs/17/release/vc_redist.x64.exe)

---

### Linux Installation

#### Option 1: AppImage (Recommended - Works on Any Distribution)

```bash
# Download the AppImage
wget https://your-download-url/ITGenie-1.0.0.AppImage

# Make it executable
chmod +x ITGenie-1.0.0.AppImage

# Run the application
./ITGenie-1.0.0.AppImage
```

To integrate with your desktop:
```bash
# Create desktop entry
mkdir -p ~/.local/share/applications
cat > ~/.local/share/applications/itgenie.desktop << 'EOF'
[Desktop Entry]
Name=ITGenie
Comment=AI IT Support Copilot
Exec=/path/to/ITGenie-1.0.0.AppImage
Icon=itgenie
Type=Application
Categories=Utility;
EOF
```

#### Option 2: DEB Package (Ubuntu/Debian)

```bash
# Download the .deb package
wget https://your-download-url/ITGenie-1.0.0.deb

# Install using dpkg
sudo dpkg -i ITGenie-1.0.0.deb

# Fix any dependency issues
sudo apt-get install -f

# Or install using apt directly
sudo apt install ./ITGenie-1.0.0.deb
```

Launch from Applications menu or run:
```bash
itgenie
```

#### Linux Troubleshooting

- **AppImage won't run**: Install FUSE: `sudo apt install fuse libfuse2`
- **Sandbox errors**: Run with `--no-sandbox` flag
- **GPU issues**: Run with `--disable-gpu` flag

---

## Configuration

### First-Time Setup

1. Launch ITGenie
2. You'll be prompted to configure:
   - Company Name
   - IT Support Email
   - Backend Server URL (if using remote server)

### Backend Configuration

For local backend:
1. The application includes a bundled Python backend
2. It starts automatically when you launch the app
3. MongoDB must be running locally

For remote backend:
1. Deploy the backend to your server
2. Configure the API URL in Settings

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| MONGO_URL | MongoDB connection string | `mongodb://localhost:27017` |
| DB_NAME | Database name | `itgenie` |
| JWT_SECRET_KEY | Secret for JWT tokens | (required) |
| OPENAI_API_KEY | For AI features | (optional) |

---

## Updating the Application

### Windows
1. Download the new installer
2. Run it - it will update the existing installation

### Linux (AppImage)
1. Download the new AppImage
2. Replace the old file
3. Make executable: `chmod +x ITGenie-1.0.0.AppImage`

### Linux (DEB)
```bash
sudo apt install ./ITGenie-1.0.0.deb
```

---

## Uninstallation

### Windows
1. Open "Add or Remove Programs"
2. Find "ITGenie"
3. Click "Uninstall"

Or run the uninstaller from the installation directory.

### Linux (DEB)
```bash
sudo apt remove itgenie
```

### Linux (AppImage)
Simply delete the AppImage file and any desktop entries:
```bash
rm ~/.local/share/applications/itgenie.desktop
```

---

## System Requirements

### Minimum
- 4 GB RAM
- 500 MB disk space
- 1280x720 display
- Internet connection (for AI features)

### Recommended
- 8 GB RAM
- 1 GB disk space
- 1920x1080 display
- Stable internet connection

---

## Support

For issues or questions:
- Email: support@yourcompany.com
- Documentation: https://docs.itgenie.app
- GitHub Issues: https://github.com/yourcompany/itgenie/issues

---

## License

Copyright © 2026 Your Company. All rights reserved.
