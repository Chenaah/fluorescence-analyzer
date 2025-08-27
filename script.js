class FluorescenceAnalyzer {
    constructor() {
        this.image = null;
        this.imageData = null;
        this.roi = [];
        this.isDrawingROI = false;
        this.isMouseDown = false;
        this.analysisResults = null;
        this.greenThreshold = 20;
        this.redThreshold = 10;
        
        this.initializeElements();
        this.setupEventListeners();
    }
    
    initializeElements() {
        this.uploadBox = document.getElementById('uploadBox');
        this.imageInput = document.getElementById('imageInput');
        this.controlsPanel = document.getElementById('controlsPanel');
        this.canvasSection = document.getElementById('canvasSection');
        this.resultsPanel = document.getElementById('resultsPanel');
        this.imageCanvas = document.getElementById('imageCanvas');
        this.overlayCanvas = document.getElementById('overlayCanvas');
        this.imageCtx = this.imageCanvas.getContext('2d');
        this.overlayCtx = this.overlayCanvas.getContext('2d');
        
        // Controls
        this.drawRoiBtn = document.getElementById('drawRoiBtn');
        this.clearRoiBtn = document.getElementById('clearRoiBtn');
        this.analyzeBtn = document.getElementById('analyzeBtn');
        this.exportBtn = document.getElementById('exportBtn');
        this.greenThresholdSlider = document.getElementById('greenThreshold');
        this.redThresholdSlider = document.getElementById('redThreshold');
        this.greenValue = document.getElementById('greenValue');
        this.redValue = document.getElementById('redValue');
        
        // Checkboxes
        this.showGreenClusters = document.getElementById('showGreenClusters');
        this.showRedClusters = document.getElementById('showRedClusters');
        this.showSurrounded = document.getElementById('showSurrounded');
    }
    
    setupEventListeners() {
        // Image upload
        this.uploadBox.addEventListener('click', () => this.imageInput.click());
        this.uploadBox.addEventListener('dragover', this.handleDragOver.bind(this));
        this.uploadBox.addEventListener('drop', this.handleDrop.bind(this));
        this.imageInput.addEventListener('change', this.handleImageUpload.bind(this));
        
        // ROI controls
        this.drawRoiBtn.addEventListener('click', this.toggleROIDrawing.bind(this));
        this.clearRoiBtn.addEventListener('click', this.clearROI.bind(this));
        this.imageCanvas.addEventListener('mousedown', this.handleCanvasMouseDown.bind(this));
        this.imageCanvas.addEventListener('mousemove', this.handleCanvasMouseMove.bind(this));
        this.imageCanvas.addEventListener('mouseup', this.handleCanvasMouseUp.bind(this));
        this.imageCanvas.addEventListener('mouseleave', this.handleCanvasMouseUp.bind(this));
        
        // Analysis controls
        this.analyzeBtn.addEventListener('click', this.analyzeImage.bind(this));
        this.exportBtn.addEventListener('click', this.exportResults.bind(this));
        
        // Threshold sliders
        this.greenThresholdSlider.addEventListener('input', this.updateGreenThreshold.bind(this));
        this.redThresholdSlider.addEventListener('input', this.updateRedThreshold.bind(this));
        
        // Visualization checkboxes
        this.showGreenClusters.addEventListener('change', this.updateVisualization.bind(this));
        this.showRedClusters.addEventListener('change', this.updateVisualization.bind(this));
        this.showSurrounded.addEventListener('change', this.updateVisualization.bind(this));
    }
    
    handleDragOver(e) {
        e.preventDefault();
        this.uploadBox.classList.add('dragover');
    }
    
    handleDrop(e) {
        e.preventDefault();
        this.uploadBox.classList.remove('dragover');
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            this.loadImage(files[0]);
        }
    }
    
    handleImageUpload(e) {
        console.log('📁 File upload triggered');
        const file = e.target.files[0];
        if (file) {
            console.log('📄 File selected:', file.name, file.type, `${(file.size/1024/1024).toFixed(2)} MB`);
            this.loadImage(file);
        } else {
            console.log('❌ No file selected');
        }
    }
    
    loadImage(file) {
        console.log('🔄 Starting image load process...');
        const fileName = file.name.toLowerCase();
        const isTiff = fileName.endsWith('.tif') || fileName.endsWith('.tiff');
        
        console.log(`📋 File analysis: ${isTiff ? 'TIFF' : 'Standard'} format detected`);
        
        try {
            if (isTiff) {
                this.loadTiffImage(file);
            } else {
                this.loadStandardImage(file);
            }
        } catch (error) {
            console.error('💥 Error in loadImage:', error);
            alert('Error processing image file. Please try again.');
        }
    }
    
    loadStandardImage(file) {
        console.log('🖼️ Loading standard image format...');
        const reader = new FileReader();
        reader.onload = (e) => {
            console.log('📖 FileReader completed, creating image object...');
            this.image = new Image();
            this.image.onload = () => {
                console.log(`✅ Standard image loaded: ${this.image.width}×${this.image.height}`);
                this.setupCanvas();
                this.showControls();
            };
            this.image.onerror = (error) => {
                console.error('❌ Error loading standard image:', error);
                alert('Error loading image. Please check the file format and try again.');
            };
            this.image.src = e.target.result;
        };
        reader.onerror = (error) => {
            console.error('❌ FileReader error:', error);
            alert('Error reading image file. Please try again.');
        };
        reader.readAsDataURL(file);
    }
    
    loadTiffImage(file) {
        console.log('🔍 Loading TIFF file:', file.name, `(${(file.size/1024/1024).toFixed(2)} MB)`);
        
        // Show loading indicator
        this.uploadBox.style.opacity = '0.7';
        this.uploadBox.innerHTML = '<i class="upload-icon">⏳</i><p>Processing TIFF file...</p>';
        
        const reader = new FileReader();
        reader.onload = async (e) => {
            const arrayBuffer = e.target.result;
            
            // Method 1: Enhanced UTIF.js (best for LZW compression)
            if (typeof UTIF !== 'undefined') {
                try {
                    console.log('📦 Trying UTIF.js (LZW compression support)...');
                    
                    const ifds = UTIF.decode(arrayBuffer);
                    if (ifds && ifds.length > 0) {
                        const firstImage = ifds[0];
                        console.log(`📊 TIFF info: ${firstImage.width}×${firstImage.height}, ${firstImage.t258?.[0] || 8}-bit, compression: ${this.getTiffCompressionName(firstImage.t259?.[0])}`);
                        
                        UTIF.decodeImage(arrayBuffer, firstImage);
                        
                        const canvas = document.createElement('canvas');
                        canvas.width = firstImage.width;
                        canvas.height = firstImage.height;
                        const ctx = canvas.getContext('2d');
                        
                        // Convert to RGBA8
                        const rgba = UTIF.toRGBA8(firstImage);
                        const imageData = ctx.createImageData(firstImage.width, firstImage.height);
                        
                        // Copy RGBA data
                        for (let i = 0; i < rgba.length; i++) {
                            imageData.data[i] = rgba[i];
                        }
                        
                        ctx.putImageData(imageData, 0, 0);
                        
                        // Success!
                        this.finalizeTiffLoading(canvas, 'UTIF.js');
                        return;
                    }
                } catch (error) {
                    console.log('❌ UTIF.js failed:', error.message);
                }
            }
            
            // Method 2: GeoTIFF (robust alternative)
            if (typeof GeoTIFF !== 'undefined') {
                try {
                    console.log('🌍 Trying GeoTIFF library...');
                    
                    const tiff = await GeoTIFF.fromArrayBuffer(arrayBuffer);
                    const image = await tiff.getImage();
                    const rasters = await image.readRasters();
                    
                    const canvas = document.createElement('canvas');
                    canvas.width = image.getWidth();
                    canvas.height = image.getHeight();
                    const ctx = canvas.getContext('2d');
                    const imageData = ctx.createImageData(canvas.width, canvas.height);
                    
                    // Handle different channel configurations
                    if (rasters.length >= 3) {
                        // RGB or RGBA
                        for (let i = 0; i < imageData.data.length; i += 4) {
                            const pixelIndex = i / 4;
                            imageData.data[i] = rasters[0][pixelIndex] || 0;     // R
                            imageData.data[i + 1] = rasters[1][pixelIndex] || 0; // G
                            imageData.data[i + 2] = rasters[2][pixelIndex] || 0; // B
                            imageData.data[i + 3] = rasters[3] ? rasters[3][pixelIndex] : 255; // A
                        }
                    } else if (rasters.length === 1) {
                        // Grayscale
                        for (let i = 0; i < imageData.data.length; i += 4) {
                            const pixelIndex = i / 4;
                            const gray = rasters[0][pixelIndex] || 0;
                            imageData.data[i] = gray;     // R
                            imageData.data[i + 1] = gray; // G
                            imageData.data[i + 2] = gray; // B
                            imageData.data[i + 3] = 255;  // A
                        }
                    }
                    
                    ctx.putImageData(imageData, 0, 0);
                    this.finalizeTiffLoading(canvas, 'GeoTIFF');
                    return;
                    
                } catch (error) {
                    console.log('❌ GeoTIFF failed:', error.message);
                }
            }
            
            // Method 3: TIFF.js (original)
            if (typeof Tiff !== 'undefined') {
                try {
                    console.log('📄 Trying TIFF.js library...');
                    const tiff = new Tiff({ buffer: arrayBuffer });
                    const canvas = tiff.toCanvas();
                    
                    this.finalizeTiffLoading(canvas, 'TIFF.js');
                    return;
                    
                } catch (error) {
                    console.log('❌ TIFF.js failed:', error.message);
                }
            }
            
            // Method 4: Browser native (last resort)
            console.log('🌐 Trying browser native TIFF support...');
            try {
                const blob = new Blob([arrayBuffer], { type: 'image/tiff' });
                const url = URL.createObjectURL(blob);
                
                this.image = new Image();
                this.image.onload = () => {
                    console.log('✅ TIFF loaded with browser native support');
                    this.resetUploadBox();
                    this.setupCanvas();
                    this.showControls();
                    URL.revokeObjectURL(url);
                };
                
                this.image.onerror = () => {
                    console.log('❌ Browser native TIFF support failed');
                    this.handleTiffFailure();
                    URL.revokeObjectURL(url);
                };
                
                this.image.src = url;
                return;
                
            } catch (error) {
                console.log('❌ Browser native failed:', error.message);
            }
            
            // All methods failed
            this.handleTiffFailure();
        };
        
        reader.onerror = (error) => {
            console.error('📁 FileReader error:', error);
            this.resetUploadBox();
            alert('Error reading TIFF file. Please try again.');
        };
        
        reader.readAsArrayBuffer(file);
    }
    
    finalizeTiffLoading(canvas, method) {
        console.log(`✅ TIFF loaded successfully with ${method}`);
        
        this.image = new Image();
        this.image.onload = () => {
            this.resetUploadBox();
            this.setupCanvas();
            this.showControls();
        };
        this.image.onerror = () => {
            console.error('❌ Error converting canvas to image');
            this.handleTiffFailure();
        };
        
        this.image.src = canvas.toDataURL('image/png');
    }
    
    handleTiffFailure() {
        console.log('❌ All TIFF loading methods failed');
        this.resetUploadBox();
        
        const message = `Unable to load this TIFF file automatically.
        
This TIFF format may use unsupported compression or features.

Solutions:
• Convert to PNG using ImageJ, Photoshop, or online converter
• Try a different TIFF file
• Use JPEG or PNG format instead

The analysis will work identically with converted files!`;
        
        alert(message);
    }
    
    resetUploadBox() {
        this.uploadBox.style.opacity = '1';
        this.uploadBox.innerHTML = `
            <i class="upload-icon">📁</i>
            <p>Drop fluorescence image here or click to upload<br>
            <small>Supports JPEG, PNG, TIFF, and other formats</small><br>
            <small style="color: #666;">💡 If TIFF doesn't work, try converting to PNG first</small></p>
            <input type="file" id="imageInput" accept="image/*,.tif,.tiff" hidden>
        `;
        
        // Re-establish the file input reference and event listener
        this.imageInput = document.getElementById('imageInput');
        this.imageInput.addEventListener('change', this.handleImageUpload.bind(this));
    }
    
    getTiffCompressionName(compressionCode) {
        const compressions = {
            1: 'None',
            2: 'CCITT 1D',
            3: 'Group 3 Fax',
            4: 'Group 4 Fax',
            5: 'LZW',
            6: 'JPEG (old)',
            7: 'JPEG',
            8: 'Deflate',
            32773: 'PackBits'
        };
        return compressions[compressionCode] || `Unknown (${compressionCode})`;
    }
    
    setupCanvas() {
        const maxWidth = 800;
        const maxHeight = 600;
        let { width, height } = this.image;
        
        // Scale image to fit display
        if (width > maxWidth || height > maxHeight) {
            const ratio = Math.min(maxWidth / width, maxHeight / height);
            width *= ratio;
            height *= ratio;
        }
        
        this.imageCanvas.width = width;
        this.imageCanvas.height = height;
        this.overlayCanvas.width = width;
        this.overlayCanvas.height = height;
        
        this.imageCtx.drawImage(this.image, 0, 0, width, height);
        this.extractImageData();
    }
    
    extractImageData() {
        this.imageData = this.imageCtx.getImageData(0, 0, this.imageCanvas.width, this.imageCanvas.height);
    }
    
    showControls() {
        this.controlsPanel.style.display = 'block';
        this.canvasSection.style.display = 'block';
        this.controlsPanel.classList.add('fade-in');
        this.canvasSection.classList.add('fade-in');
    }
    
    toggleROIDrawing() {
        this.isDrawingROI = !this.isDrawingROI;
        if (this.isDrawingROI) {
            this.drawRoiBtn.textContent = 'Disable ROI Drawing';
            this.drawRoiBtn.classList.add('btn-active');
            this.imageCanvas.style.cursor = 'crosshair';
        } else {
            this.drawRoiBtn.textContent = 'Enable ROI Drawing';
            this.drawRoiBtn.classList.remove('btn-active');
            this.imageCanvas.style.cursor = 'default';
        }
    }
    
    handleCanvasMouseDown(e) {
        if (!this.isDrawingROI) return;
        
        this.isMouseDown = true;
        this.roi = []; // Start new ROI
        
        const rect = this.imageCanvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        // Scale coordinates to actual canvas size
        const scaleX = this.imageCanvas.width / rect.width;
        const scaleY = this.imageCanvas.height / rect.height;
        
        this.roi.push({ x: x * scaleX, y: y * scaleY });
        this.drawROI();
    }
    
    handleCanvasMouseMove(e) {
        if (!this.isDrawingROI || !this.isMouseDown) return;
        
        const rect = this.imageCanvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        const scaleX = this.imageCanvas.width / rect.width;
        const scaleY = this.imageCanvas.height / rect.height;
        
        // Add point to ROI path
        const newPoint = { x: x * scaleX, y: y * scaleY };
        
        // Only add point if it's far enough from the last point (smooth the path)
        const lastPoint = this.roi[this.roi.length - 1];
        const distance = Math.sqrt(Math.pow(newPoint.x - lastPoint.x, 2) + Math.pow(newPoint.y - lastPoint.y, 2));
        
        if (distance > 3) { // Minimum distance between points
            this.roi.push(newPoint);
            this.drawROI();
        }
    }
    
    handleCanvasMouseUp(e) {
        if (!this.isDrawingROI || !this.isMouseDown) return;
        
        this.isMouseDown = false;
        
        // Close the ROI path if we have enough points
        if (this.roi.length > 2) {
            this.drawROI(); // Final draw with closed path
        }
    }
    
    drawROI() {
        this.overlayCtx.clearRect(0, 0, this.overlayCanvas.width, this.overlayCanvas.height);
        
        if (this.roi.length === 0) return;
        
        this.overlayCtx.strokeStyle = '#00ff00';
        this.overlayCtx.lineWidth = 2;
        this.overlayCtx.setLineDash([5, 5]);
        
        this.overlayCtx.beginPath();
        this.overlayCtx.moveTo(this.roi[0].x, this.roi[0].y);
        
        for (let i = 1; i < this.roi.length; i++) {
            this.overlayCtx.lineTo(this.roi[i].x, this.roi[i].y);
        }
        
        // Close the path if we're not actively drawing and have enough points
        if (!this.isMouseDown && this.roi.length > 2) {
            this.overlayCtx.closePath();
        }
        
        this.overlayCtx.stroke();
        
        // Draw start point more prominently
        if (this.roi.length > 0) {
            this.overlayCtx.fillStyle = '#00ff00';
            this.overlayCtx.beginPath();
            this.overlayCtx.arc(this.roi[0].x, this.roi[0].y, 4, 0, 2 * Math.PI);
            this.overlayCtx.fill();
        }
        
        this.overlayCtx.setLineDash([]);
    }
    
    clearROI() {
        this.roi = [];
        this.isDrawingROI = false;
        this.isMouseDown = false;
        this.drawRoiBtn.textContent = 'Enable ROI Drawing';
        this.drawRoiBtn.classList.remove('btn-active');
        this.imageCanvas.style.cursor = 'default';
        this.overlayCtx.clearRect(0, 0, this.overlayCanvas.width, this.overlayCanvas.height);
        this.analysisResults = null;
        this.exportBtn.disabled = true;
        this.resultsPanel.style.display = 'none';
    }
    
    updateGreenThreshold() {
        this.greenThreshold = parseInt(this.greenThresholdSlider.value);
        this.greenValue.textContent = this.greenThreshold;
        if (this.analysisResults) {
            // Re-run analysis with new threshold
            this.reAnalyzeWithNewThresholds();
        }
    }
    
    updateRedThreshold() {
        this.redThreshold = parseInt(this.redThresholdSlider.value);
        this.redValue.textContent = this.redThreshold;
        if (this.analysisResults) {
            // Re-run analysis with new threshold
            this.reAnalyzeWithNewThresholds();
        }
    }
    
    reAnalyzeWithNewThresholds() {
        // Add subtle visual feedback
        this.resultsPanel.style.opacity = '0.7';
        
        // Use setTimeout to make it feel responsive
        setTimeout(() => {
            try {
                this.performAnalysis();
                this.displayResults();
                this.updateVisualization();
                this.resultsPanel.style.opacity = '1';
            } catch (error) {
                console.error('Re-analysis failed:', error);
                this.resultsPanel.style.opacity = '1';
            }
        }, 10);
    }
    
    analyzeImage() {
        if (!this.imageData || this.roi.length < 3) {
            alert('Please upload an image and draw a ROI first.');
            return;
        }
        
        this.analyzeBtn.classList.add('loading');
        this.analyzeBtn.disabled = true;
        
        setTimeout(() => {
            try {
                this.performAnalysis();
                this.displayResults();
                this.updateVisualization();
                this.exportBtn.disabled = false;
                this.resultsPanel.style.display = 'block';
                this.resultsPanel.classList.add('fade-in');
            } catch (error) {
                console.error('Analysis failed:', error);
                alert('Analysis failed. Please try again.');
            } finally {
                this.analyzeBtn.classList.remove('loading');
                this.analyzeBtn.disabled = false;
            }
        }, 100);
    }
    
    performAnalysis() {
        const { width, height, data } = this.imageData;
        
        // Create masks for ROI and green channel (focus on green clusters)
        const roiMask = this.createROIMask(width, height);
        const greenMask = this.createChannelMask(data, width, height, 'green', this.greenThreshold);
        const redMask = this.createChannelMask(data, width, height, 'red', this.redThreshold);
        
        // Apply ROI to channel masks
        for (let i = 0; i < roiMask.length; i++) {
            if (!roiMask[i]) {
                greenMask[i] = false;
                redMask[i] = false;
            }
        }
        
        // Find green clusters (main focus)
        const greenClusters = this.findClusters(greenMask, width, height);
        
        // Analyze green clusters
        const greenAnalysis = this.analyzeClusters(greenClusters);
        
        // Analyze green clusters in context of red background
        const surroundedAnalysis = this.analyzeGreenClustersInRedContext(greenClusters, redMask, width, height, data);
        
        this.analysisResults = {
            greenClusters,
            greenAnalysis,
            surroundedAnalysis,
            roiMask,
            greenMask,
            redMask
        };
    }
    
    createROIMask(width, height) {
        const mask = new Array(width * height).fill(false);
        
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                if (this.isPointInPolygon(x, y, this.roi)) {
                    mask[y * width + x] = true;
                }
            }
        }
        
        return mask;
    }
    
    isPointInPolygon(x, y, polygon) {
        let inside = false;
        for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
            if (((polygon[i].y > y) !== (polygon[j].y > y)) &&
                (x < (polygon[j].x - polygon[i].x) * (y - polygon[i].y) / (polygon[j].y - polygon[i].y) + polygon[i].x)) {
                inside = !inside;
            }
        }
        return inside;
    }
    
    createChannelMask(data, width, height, channel, threshold) {
        const mask = new Array(width * height).fill(false);
        const channelIndex = channel === 'red' ? 0 : 1; // R=0, G=1
        
        for (let i = 0; i < mask.length; i++) {
            const pixelIndex = i * 4;
            const value = data[pixelIndex + channelIndex];
            mask[i] = value > threshold;
        }
        
        return mask;
    }
    
    findClusters(mask, width, height) {
        const visited = new Array(mask.length).fill(false);
        const clusters = [];
        
        const directions = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
        
        for (let i = 0; i < mask.length; i++) {
            if (mask[i] && !visited[i]) {
                const cluster = [];
                const stack = [i];
                
                while (stack.length > 0) {
                    const current = stack.pop();
                    if (visited[current]) continue;
                    
                    visited[current] = true;
                    cluster.push(current);
                    
                    const x = current % width;
                    const y = Math.floor(current / width);
                    
                    for (const [dx, dy] of directions) {
                        const nx = x + dx;
                        const ny = y + dy;
                        
                        if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
                            const neighborIndex = ny * width + nx;
                            if (mask[neighborIndex] && !visited[neighborIndex]) {
                                stack.push(neighborIndex);
                            }
                        }
                    }
                }
                
                if (cluster.length > 0) {
                    clusters.push(cluster);
                }
            }
        }
        
        return clusters;
    }
    
    analyzeClusters(clusters) {
        const totalCount = clusters.length;
        const singletons = clusters.filter(cluster => cluster.length === 1).length;
        const totalSize = clusters.reduce((sum, cluster) => sum + cluster.length, 0);
        const avgSize = totalCount > 0 ? totalSize / totalCount : 0;
        const sizes = clusters.map(cluster => cluster.length);
        
        return {
            totalCount,
            singletons,
            totalSize,
            avgSize: Math.round(avgSize * 100) / 100,
            sizes
        };
    }
    
    analyzeGreenClustersInRedContext(greenClusters, redMask, width, height, imageData) {
        let greenInRed = 0;
        let greenInBlack = 0;
        let totalGreenClusters = greenClusters.length;
        
        // Analyze each green cluster's surrounding context
        for (const cluster of greenClusters) {
            const context = this.analyzeClusterContext(cluster, redMask, width, height, imageData);
            
            if (context.surroundedByRed) {
                greenInRed++;
            } else if (context.surroundedByBlack) {
                greenInBlack++;
            }
        }
        
        return {
            totalGreenClusters,
            greenInRed,
            greenInBlack,
            rescueEvents: greenInRed, // Green islands in red fields are rescue events
            percentageInRed: totalGreenClusters > 0 ? ((greenInRed / totalGreenClusters) * 100).toFixed(1) : 0
        };
    }
    
    analyzeClusterContext(cluster, redMask, width, height, imageData) {
        const directions = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
        const clusterSet = new Set(cluster);
        let redPixels = 0;
        let blackPixels = 0;
        let totalBoundaryPixels = 0;
        
        // Analyze the surrounding context of the cluster
        for (const pixelIndex of cluster) {
            const x = pixelIndex % width;
            const y = Math.floor(pixelIndex / width);
            
            for (const [dx, dy] of directions) {
                const nx = x + dx;
                const ny = y + dy;
                
                if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
                    const neighborIndex = ny * width + nx;
                    
                    if (!clusterSet.has(neighborIndex)) {
                        totalBoundaryPixels++;
                        
                        if (redMask[neighborIndex]) {
                            redPixels++;
                        } else {
                            // Check if it's actually black/dark (low intensity in all channels)
                            const dataIndex = neighborIndex * 4;
                            const r = imageData[dataIndex];
                            const g = imageData[dataIndex + 1];
                            const b = imageData[dataIndex + 2];
                            const intensity = (r + g + b) / 3;
                            
                            if (intensity < 50) { // Dark threshold
                                blackPixels++;
                            }
                        }
                    }
                }
            }
        }
        
        const redRatio = totalBoundaryPixels > 0 ? redPixels / totalBoundaryPixels : 0;
        const blackRatio = totalBoundaryPixels > 0 ? blackPixels / totalBoundaryPixels : 0;
        
        return {
            surroundedByRed: redRatio > 0.3, // Lowered threshold for more sensitive detection
            surroundedByBlack: blackRatio > 0.5,
            redRatio,
            blackRatio,
            totalBoundaryPixels
        };
    }
    
    isClusterSurrounded(cluster, surroundingMask, width, height) {
        const directions = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
        const clusterSet = new Set(cluster);
        let surroundingPixels = 0;
        let totalBoundaryPixels = 0;
        
        for (const pixelIndex of cluster) {
            const x = pixelIndex % width;
            const y = Math.floor(pixelIndex / width);
            
            for (const [dx, dy] of directions) {
                const nx = x + dx;
                const ny = y + dy;
                
                if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
                    const neighborIndex = ny * width + nx;
                    
                    if (!clusterSet.has(neighborIndex)) {
                        totalBoundaryPixels++;
                        if (surroundingMask[neighborIndex]) {
                            surroundingPixels++;
                        }
                    }
                }
            }
        }
        
        // Consider surrounded if >30% of boundary pixels are of the surrounding type (more sensitive)
        return totalBoundaryPixels > 0 && (surroundingPixels / totalBoundaryPixels) > 0.3;
    }
    
    displayResults() {
        const { greenAnalysis, surroundedAnalysis } = this.analysisResults;
        
        // Green cluster analysis (main focus)
        document.getElementById('greenClusterCount').textContent = greenAnalysis.totalCount;
        document.getElementById('greenSingletons').textContent = greenAnalysis.singletons;
        document.getElementById('greenAvgSize').textContent = greenAnalysis.avgSize;
        
        // Hide red cluster analysis (not the focus)
        document.getElementById('redClusterCount').textContent = 'N/A';
        document.getElementById('redSingletons').textContent = 'N/A';
        document.getElementById('redAvgSize').textContent = 'N/A';
        
        // Green in red context analysis
        document.getElementById('greenInRed').textContent = `${surroundedAnalysis.greenInRed} (${surroundedAnalysis.percentageInRed}%)`;
        document.getElementById('redInGreen').textContent = `${surroundedAnalysis.greenInBlack} (in black background)`;
        document.getElementById('rescueEvents').textContent = surroundedAnalysis.rescueEvents;
    }
    
    updateVisualization() {
        if (!this.analysisResults) return;
        
        this.overlayCtx.clearRect(0, 0, this.overlayCanvas.width, this.overlayCanvas.height);
        
        const { width, height } = this.imageData;
        
        // Draw ROI
        this.drawROI();
        
        // Draw green clusters (main focus)
        if (this.showGreenClusters.checked) {
            this.drawClusters(this.analysisResults.greenClusters, width, '#00ff0080', '#00ff00');
        }
        
        // Show red background for context (optional)
        if (this.showRedClusters.checked) {
            this.drawRedBackground(width, height);
        }
        
        // Highlight green clusters in red context
        if (this.showSurrounded.checked) {
            this.highlightGreenClustersInRed(width, height);
        }
    }
    
    drawClusters(clusters, width, fillColor, strokeColor) {
        this.overlayCtx.fillStyle = fillColor;
        this.overlayCtx.strokeStyle = strokeColor;
        this.overlayCtx.lineWidth = 1;
        
        for (const cluster of clusters) {
            for (const pixelIndex of cluster) {
                const x = pixelIndex % width;
                const y = Math.floor(pixelIndex / width);
                this.overlayCtx.fillRect(x, y, 1, 1);
            }
        }
    }
    
    drawRedBackground(width, height) {
        const { redMask } = this.analysisResults;
        
        this.overlayCtx.fillStyle = '#ff000020'; // Very transparent red
        
        for (let i = 0; i < redMask.length; i++) {
            if (redMask[i]) {
                const x = i % width;
                const y = Math.floor(i / width);
                this.overlayCtx.fillRect(x, y, 1, 1);
            }
        }
    }
    
    highlightGreenClustersInRed(width, height) {
        const { greenClusters, redMask } = this.analysisResults;
        
        this.overlayCtx.strokeStyle = '#ffff00';
        this.overlayCtx.lineWidth = 3;
        
        // Highlight green clusters that are surrounded by red
        for (const cluster of greenClusters) {
            const context = this.analyzeClusterContext(cluster, redMask, width, height, this.imageData.data);
            if (context.surroundedByRed) {
                this.drawClusterBoundary(cluster, width);
            }
        }
    }
    
    highlightSurroundedClusters() {
        // This is now just an alias for the green-focused version
        const { width, height } = this.imageData;
        this.highlightGreenClustersInRed(width, height);
    }
    
    drawClusterBoundary(cluster, width) {
        const clusterSet = new Set(cluster);
        const boundaryPixels = new Set();
        
        for (const pixelIndex of cluster) {
            const x = pixelIndex % width;
            const y = Math.floor(pixelIndex / width);
            
            // Check if this pixel is on the boundary
            const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
            for (const [dx, dy] of directions) {
                const neighborIndex = (y + dy) * width + (x + dx);
                if (!clusterSet.has(neighborIndex)) {
                    boundaryPixels.add(pixelIndex);
                    break;
                }
            }
        }
        
        // Draw boundary
        this.overlayCtx.beginPath();
        for (const pixelIndex of boundaryPixels) {
            const x = pixelIndex % width;
            const y = Math.floor(pixelIndex / width);
            this.overlayCtx.rect(x - 0.5, y - 0.5, 2, 2);
        }
        this.overlayCtx.stroke();
    }
    
    exportResults() {
        if (!this.analysisResults) return;
        
        const { greenAnalysis, surroundedAnalysis, greenClusters } = this.analysisResults;
        const { width, height } = this.imageData;
        
        let csvContent = 'data:text/csv;charset=utf-8,';
        
        // Header
        csvContent += 'Green Cluster Analysis Results\n\n';
        csvContent += 'Parameter,Value\n';
        csvContent += `Green Threshold,${this.greenThreshold}\n`;
        csvContent += `Red Threshold,${this.redThreshold}\n`;
        csvContent += `ROI Points,${this.roi.length}\n\n`;
        
        // Summary statistics (focused on green clusters)
        csvContent += 'Green Cluster Summary\n';
        csvContent += 'Metric,Value\n';
        csvContent += `Total Green Clusters,${greenAnalysis.totalCount}\n`;
        csvContent += `Green Singletons,${greenAnalysis.singletons}\n`;
        csvContent += `Average Cluster Size (px²),${greenAnalysis.avgSize}\n`;
        csvContent += `Total Green Area (px²),${greenAnalysis.totalSize}\n\n`;
        
        // Context analysis
        csvContent += 'Green Clusters in Context\n';
        csvContent += 'Metric,Count,Percentage\n';
        csvContent += `Green Islands in Red,${surroundedAnalysis.greenInRed},${surroundedAnalysis.percentageInRed}%\n`;
        csvContent += `Green in Black Background,${surroundedAnalysis.greenInBlack},-\n`;
        csvContent += `Potential Rescue Events,${surroundedAnalysis.rescueEvents},-\n\n`;
        
        // Individual green cluster data
        csvContent += 'Individual Green Cluster Details\n';
        csvContent += 'Cluster ID,Size (px²),Centroid X,Centroid Y,In Red Context,In Black Context,Red Boundary %,Black Boundary %\n';
        greenClusters.forEach((cluster, i) => {
            const centroid = this.calculateCentroid(cluster, width);
            const context = this.analyzeClusterContext(cluster, this.analysisResults.redMask, width, height, this.imageData.data);
            csvContent += `G${i + 1},${cluster.length},${centroid.x.toFixed(1)},${centroid.y.toFixed(1)},${context.surroundedByRed},${context.surroundedByBlack},${(context.redRatio * 100).toFixed(1)},${(context.blackRatio * 100).toFixed(1)}\n`;
        });
        
        // ROI coordinates
        csvContent += '\nROI Coordinates\n';
        csvContent += 'Point,X,Y\n';
        this.roi.forEach((point, i) => {
            csvContent += `${i + 1},${point.x.toFixed(1)},${point.y.toFixed(1)}\n`;
        });
        
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement('a');
        link.setAttribute('href', encodedUri);
        link.setAttribute('download', `green_cluster_analysis_${new Date().toISOString().slice(0, 10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
    
    calculateCentroid(cluster, width) {
        let sumX = 0, sumY = 0;
        for (const pixelIndex of cluster) {
            sumX += pixelIndex % width;
            sumY += Math.floor(pixelIndex / width);
        }
        return {
            x: sumX / cluster.length,
            y: sumY / cluster.length
        };
    }
}

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 Fluorescence Analyzer starting...');
    
    // Check library availability
    console.log('📚 Library availability check:');
    console.log('  UTIF.js:', typeof UTIF !== 'undefined' ? '✅ Available' : '❌ Missing');
    console.log('  TIFF.js:', typeof Tiff !== 'undefined' ? '✅ Available' : '❌ Missing');
    console.log('  GeoTIFF:', typeof GeoTIFF !== 'undefined' ? '✅ Available' : '❌ Missing');
    
    try {
        new FluorescenceAnalyzer();
        console.log('✅ Application initialized successfully');
    } catch (error) {
        console.error('💥 Failed to initialize application:', error);
        alert('Application failed to start. Please check the browser console for details.');
    }
});

