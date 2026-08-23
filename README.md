# DeepShield AI Forensic

> An AI-powered deepfake detection and digital forensic analysis system built with React, Flask, Python, deep learning, and computer vision.

---

## Overview

DeepShield AI Forensic is a deepfake detection platform designed to analyze digital media and determine whether content is real or manipulated.

The project combines a modern web interface with a Python-based AI backend to provide automated media analysis and forensic insights.

The system focuses on:

- Deepfake detection
- Image and video analysis
- AI-based classification
- Ensemble model prediction
- Visual forensic analysis
- Detection confidence
- Media processing workflows

The main objective is to make deepfake analysis more accessible through a centralized forensic platform.

---

## Core Features

### 1. Secure User Interface

DeepShield provides a dedicated frontend interface for accessing the forensic analysis platform.

The interface includes authentication and protected application access.

---

### 2. Media Analysis

The system is designed to analyze digital media for signs of manipulation.

Supported workflows include:

- Image analysis
- Video frame extraction
- Deepfake classification
- Prediction confidence
- Forensic result visualization

---

### 3. AI-Based Detection

DeepShield uses deep learning models trained for manipulated-media detection.

The project uses multiple neural network architectures to improve the overall prediction workflow.

---

### 4. Ensemble Prediction

Multiple trained models can be combined to generate a final prediction.

The project includes models based on architectures such as:

- ResNet18
- MobileNetV2
- Vision Transformer (ViT)

The ensemble approach is used to combine model predictions rather than relying on a single model.

---

### 5. Forensic Visualization

The system is designed to provide visual insights into detected media.

This helps users understand the model's prediction beyond a simple Real / Fake label.

---

### 6. Video Frame Processing

Video analysis includes extracting frames from uploaded videos before sending the relevant visual information through the detection pipeline.

---

## Technology Stack

| Technology | Purpose |
|---|---|
| React.js | Frontend application |
| JavaScript / JSX | Frontend development |
| Flask | Python backend API |
| Python | AI and backend development |
| PyTorch | Deep learning framework |
| ResNet18 | Deepfake detection model |
| MobileNetV2 | Deepfake detection model |
| Vision Transformer (ViT) | Deep learning model |
| MySQL | Data storage |
| OpenCV | Image and video processing |

---

## System Architecture

```text
User
 │
 ▼
React.js Frontend
 │
 ▼
Flask Backend
 │
 ├── Media Processing
 │
 ├── AI Inference
 │
 ├── Ensemble Prediction
 │
 └── Database Operations
 │
 ▼
PyTorch Models
 │
 ├── ResNet18
 ├── MobileNetV2
 └── Vision Transformer

             # AI Detection Workflow

Upload Media
     ↓
Validate Input
     ↓
Image / Video Processing
     ↓
Frame Extraction (for video)
     ↓
Preprocessing
     ↓
Deep Learning Models
     ↓
Ensemble Prediction
     ↓
Real / Fake Classification
     ↓
Confidence Result
     ↓
Forensic Visualization


           # Machine Learning Pipeline

The project includes a training and inference workflow for deepfake detection.

The training pipeline involves:

Dataset preparation
Dataset balancing
Image preprocessing
Model training
Validation
Model evaluation
Saving trained model weights
Inference using trained models


 ▼
Detection Result

Dataset Preparation

The project includes scripts for dataset preparation and balancing before model training.

A dedicated dataset balancing script is included:

balance_dataset.py

This helps prepare a more balanced training distribution between real and manipulated samples.

Project Structure

The repository contains components for training, inference, media processing, and database interaction.

DeepShield-AI-Forensic/
│
├── balance_dataset.py
├── database.py
├── extract_frames.py
├── predict.py
├── train.py
├── requirements.txt
└── ...
Backend

The backend is built with Python and Flask.

It is responsible for:

Receiving media input
Processing requests
Running AI inference
Managing prediction workflows
Communicating with the database
Returning analysis results to the frontend
Frontend

The frontend is developed using React.js.

It provides the user-facing forensic interface for:

Authentication
Media upload
Detection requests
Prediction results
Analysis visualization
Historical information
Database

MySQL is used for application data storage.

The repository includes database-related functionality through:

database.py

Database configuration should be kept local and should not expose sensitive credentials in the public repository.

Model Inference

The inference pipeline is handled through:

predict.py

The system loads trained model weights and uses them to classify media through the detection pipeline.

Training

Model training is handled through:

train.py

The training workflow is used to prepare and train the deep learning models used by the detection system.

Video Processing

Video analysis requires extracting individual frames before image-based analysis can be performed.

The repository includes:

extract_frames.py

for the frame extraction workflow.

Development Environment

DeepShield was developed using a combination of:

React.js
Flask
Python
PyTorch
MySQL
Computer vision tools

The project was developed and tested in a local development environment.

Project Objective

The objective of DeepShield is to build an AI-assisted forensic platform capable of identifying manipulated digital media and presenting the result through an accessible web interface.

The project combines:

Web development
Artificial intelligence
Deep learning
Computer vision
Digital forensics
Database integration

into one practical system.

Key Areas Demonstrated

This project demonstrates practical work with:

React.js frontend development
Flask API development
Python programming
PyTorch deep learning
Computer vision
Image and video processing
Model training
Ensemble prediction
MySQL database integration
Author

Atiqa Ansari

Portfolio Project — DeepShield AI Forensic
