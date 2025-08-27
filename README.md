# Fluorescence Image Analyzer

A browser-based tool for quantitative analysis of red/green fluorescence images, specifically designed for analyzing cellular clusters in developmental biology research (e.g., GFP vs. NotchTDT expression patterns).

## Features

### 🖼️ Image Processing
- **Drag & Drop Upload**: Easy image loading with support for common image formats
- **Interactive ROI Selection**: Draw polygon regions of interest for focused analysis
- **Real-time Threshold Adjustment**: Separate sliders for green and red channel thresholds

### 🔬 Analysis Capabilities
- **Cluster Segmentation**: Automatic detection of green-only (Notch-OFF) and red-only (Notch-ON) clusters
- **Size Quantification**: Measures cluster sizes in pixels²
- **Singleton Detection**: Identifies and counts single-pixel clusters
- **Surrounded Cluster Analysis**: Detects clusters surrounded by the opposite color (potential rescue events)

### 📊 Visualization & Export
- **Interactive Overlay**: Real-time visualization of analysis results on the original image
- **Customizable Display**: Toggle visibility of different cluster types and highlights
- **CSV Export**: Comprehensive data export for downstream statistical analysis
- **Detailed Metrics**: Summary statistics and individual cluster data

## Quick Start

1. **Open the Application**: Open `index.html` in a modern web browser
2. **Upload Image**: Drag and drop your fluorescence image or click to browse
3. **Draw ROI**: Click "Draw Polygon ROI" and click points to define your analysis region
4. **Adjust Thresholds**: Use the sliders to set appropriate green and red thresholds
5. **Analyze**: Click "Analyze Clusters" to process the image
6. **Export Results**: Download comprehensive results as CSV

## Detailed Usage

### Image Upload
- **Full TIFF Support**: Native support for TIFF files commonly used in fluorescence microscopy
- **Multiple Formats**: JPEG, PNG, TIFF (.tif, .tiff), and other standard image formats
- **Preserved Resolution**: Images are scaled for display while preserving original resolution for analysis
- **Drag and Drop**: Quick workflow with drag and drop interface

### ROI (Region of Interest) Selection
- Click "Draw Polygon ROI" to start drawing
- Click points around your region of interest
- Click "Finish ROI" when complete
- Use "Clear ROI" to start over

### Threshold Adjustment

**Understanding Thresholds (0-255 scale):**

#### Green Threshold
- **Purpose**: Sets minimum brightness for pixels to be counted as green fluorescent signal
- **How it works**: Only pixels with green channel intensity > threshold become part of green clusters
- **Lower values (e.g., 30-80)**: 
  - ✅ Captures dim/weak green signals
  - ❌ May include background noise as false positives
- **Higher values (e.g., 150-200)**:
  - ✅ Only detects bright, confident green signals
  - ❌ May miss dim but real fluorescent cells
- **Default**: 128 (medium sensitivity)

#### Red Threshold  
- **Purpose**: Identifies red background regions that might surround green clusters
- **How it works**: Used to classify surrounding context (red vs. black background)
- **Lower values**: More pixels classified as "red background"
- **Higher values**: Only bright red areas count as red context
- **Impact**: Affects "Green Islands in Red" detection

#### Practical Tips:
1. **Start with defaults** (128) and adjust based on your specific images
2. **Check the visualization** - green overlay should match your expected fluorescent regions
3. **Avoid over-sensitivity** - very low thresholds capture noise
4. **Validate with known samples** - compare automated counts with manual annotation
5. **Document your settings** - use the same thresholds across samples for consistency

#### Common Threshold Ranges:
- **Bright, high-quality images**: Green 100-150, Red 100-150
- **Dim or noisy images**: Green 50-100, Red 50-100  
- **High-contrast images**: Green 150-200, Red 150-200

### Analysis Results

#### Summary Statistics
- **Total Count**: Number of clusters detected for each color
- **Singletons**: Single-pixel clusters (individual cells)
- **Average Size**: Mean cluster size in pixels²
- **Total Size**: Combined area of all clusters

#### Surrounded Analysis
- **Green Islands in Red**: Green clusters completely surrounded by red regions
- **Red Islands in Green**: Red clusters completely surrounded by green regions
- **Potential Rescue Events**: Green islands in red fields (candidate rescue events)

### Visualization Options
- **Show Green Clusters**: Toggle green cluster overlay
- **Show Red Clusters**: Toggle red cluster overlay  
- **Highlight Surrounded**: Highlight clusters surrounded by opposite color with yellow borders

### Data Export
The CSV export includes:
- Analysis parameters (thresholds, ROI info)
- Summary statistics for both channels
- Surrounded cluster analysis
- Individual cluster details (ID, size, centroid coordinates, surrounded status)
- ROI coordinate data for reproducibility

## Technical Details

### Algorithm Overview
1. **Image Segmentation**: Applies threshold-based segmentation to separate green and red channels
2. **ROI Masking**: Restricts analysis to user-defined polygon region
3. **Connected Component Analysis**: Identifies connected pixel clusters using 8-connectivity
4. **Geometric Analysis**: Calculates cluster properties (size, centroid, boundary)
5. **Spatial Relationship Analysis**: Determines which clusters are surrounded by opposite color

### Surrounded Cluster Detection
A cluster is considered "surrounded" if >70% of its boundary pixels are of the opposite color type. This algorithm:
- Identifies boundary pixels for each cluster
- Checks neighboring pixels outside the cluster
- Calculates the ratio of opposite-color neighbors
- Flags clusters meeting the threshold as "surrounded"

### Performance Considerations
- Analysis is performed client-side using JavaScript
- Large images may take several seconds to process
- Memory usage scales with image size and cluster count
- No server required - fully self-contained application

## Browser Compatibility

- **Chrome/Chromium**: Fully supported
- **Firefox**: Fully supported  
- **Safari**: Fully supported
- **Edge**: Fully supported

Requires modern browser with HTML5 Canvas and File API support.

## File Structure

```
fluorescence-analyzer/
├── index.html          # Main application interface
├── styles.css          # UI styling and responsive design
├── script.js           # Core analysis algorithms and interactions
└── README.md          # This documentation
```

## Research Applications

This tool is particularly useful for:

### Developmental Biology
- **Notch Signaling Analysis**: Quantify Notch-ON vs Notch-OFF cell populations
- **Cell Fate Mapping**: Track changes in fluorescent reporter expression
- **Rescue Event Detection**: Identify potential cell fate rescue events

### Multiciliated Cell Research
- **PIV Flow Analysis**: Link cell fate changes to functional outcomes
- **Cluster Size Distribution**: Analyze spatial organization of cell types
- **Quantitative Phenotyping**: Standardized measurement of fluorescent patterns

### General Fluorescence Microscopy
- **Co-localization Studies**: Quantify spatial relationships between markers
- **Threshold Optimization**: Interactive threshold adjustment for reproducible results
- **Batch Analysis Preparation**: Export standardized data for statistical software

## Data Analysis Workflow

1. **Image Acquisition**: Capture red/green fluorescence images
2. **Quality Control**: Verify image quality and fluorescence separation
3. **ROI Definition**: Define consistent analysis regions across samples
4. **Threshold Optimization**: Adjust thresholds for optimal segmentation
5. **Batch Analysis**: Process multiple images with consistent parameters
6. **Statistical Analysis**: Import CSV data into R/Python/GraphPad for statistics
7. **Visualization**: Create publication-ready figures

## Tips for Best Results

### Image Preparation
- Use consistent imaging parameters across samples
- Ensure adequate signal-to-noise ratio
- Avoid oversaturated pixels
- Consider background subtraction if needed

### Threshold Selection
- Start with default values (128) and adjust based on your specific images
- Lower thresholds capture dimmer fluorescence but may include noise
- Higher thresholds reduce false positives but may miss dim cells
- Validate thresholds against manual annotation when possible

### ROI Selection
- Draw ROI boundaries consistently across samples
- Exclude imaging artifacts and edge effects
- Consider biological boundaries (tissue edges, etc.)
- Document ROI selection criteria for reproducibility

## Troubleshooting

### Common Issues
- **No clusters detected**: Check threshold settings and ROI placement
- **Too many small clusters**: Increase threshold values to reduce noise
- **Missing expected clusters**: Decrease threshold values or check ROI coverage
- **Performance issues**: Try smaller images or reduce ROI size

### Browser Issues
- Clear browser cache if application doesn't load properly
- Ensure JavaScript is enabled
- Try a different browser if problems persist
- Check browser console for error messages

## Contributing

This is an open-source tool. Contributions welcome for:
- Algorithm improvements
- Additional analysis features
- UI/UX enhancements
- Documentation updates

## Citation

When using this tool in research, please cite appropriately and mention the analysis parameters used for reproducibility.

## License

This software is provided as-is for research purposes. Please ensure compliance with your institution's software policies.

---

*For questions, issues, or feature requests, please refer to the project documentation or contact the development team.*
