# Installation & Development Guide

## 1. Overview
This guide explains how to set up the "Cat & Sword" project on your local machine for both development and production.

## 2. System Requirements
- **OS**: Windows 10/11, macOS, or Linux.
- **Python**: 3.9+ (Required for texture generation tools).
- **Node.js**: 16.x+ (Required for the web server).
- **NPM**: Installed with Node.js.

## 3. Initial Setup
### Step 1: Clone the Repository
```powershell
git clone <repository_url>
cd jeu
```

### Step 2: Install Dependencies
```powershell
npm install
```

### Step 3: Generate Assets
The game uses a Python script to generate the procedural pixel-art textures.
```powershell
python generate_textures.py
```
*This will create the `/textures` folder and populate it with randomized assets.*

### Step 4: Development Mode
To run the game in development mode with hot-reloading:
```powershell
npm run dev
```
Open your browser and navigate to `http://localhost:3000`.

## 4. Build & Deployment
To prepare the game for production:
```powershell
npm run build
```
The production files will be located in the `/dist` (or `/build`) folder.

## 5. Troubleshooting
- **Python Errors**: Ensure `Pillow` is installed (`pip install Pillow`).
- **WebGL Errors**: Ensure your browser supports WebGL 2.0.
- **Path Issues**: If textures are missing, delete the `/textures` folder and re-run the Python script.
