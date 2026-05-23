// chart.js - Professional Trading Chart Implementation

class TradingChart {
    constructor() {
        this.candlestickData = [];
        this.volumeData = [];
        this.currentPrice = 68420.50;
        this.currentChange = 3.45;
        this.timeframe = '1D';
        this.isChartVisible = true;

        // DOM Elements
        this.elements = {
            candlesticks: document.getElementById('candlesticks'),
            volumeBars: document.getElementById('volumeBars'),
            btcPrice: document.querySelector('.overlay-item-pro:nth-child(1) .overlay-value-pro'),
            changeElement: document.querySelector('.overlay-item-pro:nth-child(2) .overlay-value-pro'),
            volumeElement: document.querySelector('.overlay-item-pro:nth-child(3) .overlay-value-pro'),
            aiIndicator: document.querySelector('.ai-indicator-pro'),
            timeframeBtn: document.querySelector('.chart-tool-btn-pro[data-tool="timeframe"]'),
            indicatorsBtn: document.querySelector('.chart-tool-btn-pro[data-tool="indicators"]'),
            toolsBtn: document.querySelector('.chart-tool-btn-pro[data-tool="tools"]'),
            resetBtn: document.querySelector('.chart-tool-btn-pro[data-tool="reset"]'),
            fullscreenBtn: document.querySelector('.chart-tool-btn-pro[data-tool="fullscreen"]')
        };

        this.init();
    }

    init() {
        this.generateInitialData();
        this.renderChart();
        this.setupEventListeners();
        this.startPriceUpdates();
        this.startChartAnimations();
    }

    generateInitialData() {
        // Generate realistic candlestick data
        let price = 68000;
        const candlestickCount = 40;

        for (let i = 0; i < candlestickCount; i++) {
            const open = price;
            const change = (Math.random() - 0.5) * 800; // Random change ±400
            const close = open + change;
            const high = Math.max(open, close) + Math.random() * 300;
            const low = Math.min(open, close) - Math.random() * 300;
            const isGreen = close > open;

            this.candlestickData.push({
                open,
                high,
                low,
                close,
                isGreen,
                volume: Math.random() * 100 + 30
            });

            price = close;
        }

        // Generate volume data
        for (let i = 0; i < candlestickCount; i++) {
            this.volumeData.push({
                value: Math.random() * 80 + 20,
                isGreen: this.candlestickData[i].isGreen
            });
        }
    }

    calculatePriceRange() {
        let minPrice = Infinity;
        let maxPrice = -Infinity;

        this.candlestickData.forEach(candle => {
            minPrice = Math.min(minPrice, candle.low);
            maxPrice = Math.max(maxPrice, candle.high);
        });

        // Add some padding
        const padding = (maxPrice - minPrice) * 0.1;
        return {
            min: minPrice - padding,
            max: maxPrice + padding,
            range: (maxPrice + padding) - (minPrice - padding)
        };
    }

    renderChart() {
        if (!this.elements.candlesticks || !this.elements.volumeBars) return;

        // Clear existing content
        this.elements.candlesticks.innerHTML = '';
        this.elements.volumeBars.innerHTML = '';

        const priceRange = this.calculatePriceRange();
        const containerHeight = 300;
        const candleWidth = 2.2; // Percentage of container width

        // Render candlesticks
        this.candlestickData.forEach((candle, index) => {
            const candleElement = this.createCandlestick(candle, index, priceRange, containerHeight, candleWidth);
            this.elements.candlesticks.appendChild(candleElement);
        });

        // Render volume bars
        const maxVolume = Math.max(...this.volumeData.map(v => v.value));
        this.volumeData.forEach((volume, index) => {
            const volumeBar = this.createVolumeBar(volume, index, maxVolume, candleWidth);
            this.elements.volumeBars.appendChild(volumeBar);
        });

        // Update moving average lines
        this.updateMALines();
    }

    createCandlestick(candle, index, priceRange, containerHeight, candleWidth) {
        const candleElement = document.createElement('div');
        candleElement.className = `candlestick-pro ${candle.isGreen ? 'green' : 'red'}`;

        // Calculate positions
        const candleTop = ((priceRange.max - candle.high) / priceRange.range) * containerHeight;
        const candleBottom = ((priceRange.max - candle.low) / priceRange.range) * containerHeight;
        const candleHeight = candleBottom - candleTop;

        const openPos = ((priceRange.max - candle.open) / priceRange.range) * containerHeight;
        const closePos = ((priceRange.max - candle.close) / priceRange.range) * containerHeight;

        // Set candle body (rectangle between open and close)
        const bodyTop = Math.min(openPos, closePos);
        const bodyHeight = Math.abs(openPos - closePos);

        candleElement.style.cssText = `
            position: absolute;
            left: ${index * (candleWidth + 0.3)}%;
            width: ${candleWidth}%;
            top: ${bodyTop}px;
            height: ${bodyHeight}px;
            border-radius: 2px;
            animation: candleAppear 0.5s ease-out ${index * 0.03}s both;
        `;

        // Add wick (line from high to low)
        const wickElement = document.createElement('div');
        wickElement.className = 'wick';
        wickElement.style.cssText = `
            position: absolute;
            top: ${candleTop - bodyTop}px;
            height: ${candleHeight}px;
            left: 50%;
            transform: translateX(-50%);
            width: 1px;
            background: ${candle.isGreen ? 'rgba(0, 255, 136, 0.8)' : 'rgba(255, 85, 85, 0.8)'};
        `;

        candleElement.appendChild(wickElement);

        // Add hover effect
        candleElement.addEventListener('mouseenter', () => {
            this.showCandleTooltip(candle, index, candleElement);
        });

        candleElement.addEventListener('mouseleave', () => {
            this.hideCandleTooltip();
        });

        return candleElement;
    }

    createVolumeBar(volume, index, maxVolume, barWidth) {
        const volumeBar = document.createElement('div');
        volumeBar.className = 'volume-bar-pro';

        const barHeight = (volume.value / maxVolume) * 100;
        const color = volume.isGreen ?
            'linear-gradient(to top, rgba(0, 255, 136, 0.7), rgba(0, 255, 136, 0.3))' :
            'linear-gradient(to top, rgba(255, 85, 85, 0.7), rgba(255, 85, 85, 0.3))';

        volumeBar.style.cssText = `
            height: ${barHeight}%;
            width: ${barWidth}%;
            margin-left: ${index * (barWidth + 0.3)}%;
            border-radius: 1px;
            background: ${color};
            animation: volumeAppear 0.5s ease-out ${index * 0.03}s both;
        `;

        return volumeBar;
    }

    updateMALines() {
        // Calculate SMA (Simple Moving Average) - 20 periods
        const smaPeriod = 20;
        const smaValues = [];

        for (let i = smaPeriod - 1; i < this.candlestickData.length; i++) {
            let sum = 0;
            for (let j = 0; j < smaPeriod; j++) {
                sum += this.candlestickData[i - j].close;
            }
            smaValues.push(sum / smaPeriod);
        }

        // Calculate EMA (Exponential Moving Average) - 50 periods
        const emaPeriod = 50;
        const emaValues = [];

        if (this.candlestickData.length >= emaPeriod) {
            // Start with SMA for first EMA value
            let sum = 0;
            for (let i = 0; i < emaPeriod; i++) {
                sum += this.candlestickData[i].close;
            }
            let ema = sum / emaPeriod;
            emaValues.push(ema);

            // Calculate remaining EMA values
            const multiplier = 2 / (emaPeriod + 1);

            for (let i = emaPeriod; i < this.candlestickData.length; i++) {
                ema = (this.candlestickData[i].close - ema) * multiplier + ema;
                emaValues.push(ema);
            }
        }

        // Update moving average lines visually
        this.updateMALineElements(smaValues, emaValues);
    }

    updateMALineElements(smaValues, emaValues) {
        const smaLine = document.querySelector('.ma-line-pro.sma');
        const emaLine = document.querySelector('.ma-line-pro.ema');

        if (smaLine && smaValues.length > 0) {
            // Simple animation for SMA line
            smaLine.style.animation = 'maFloat 15s ease-in-out infinite';

            // Add data points for better visualization
            const points = smaValues.map((value, index) => {
                const x = (index / smaValues.length) * 100;
                return `${x}% ${50 - (value / 1000)}%`; // Simplified positioning
            }).join(', ');

            // Create a simple path effect
            smaLine.style.background = `linear-gradient(90deg, 
                rgba(255, 170, 0, 0) 0%, 
                rgba(255, 170, 0, 0.8) 50%, 
                rgba(255, 170, 0, 0) 100%)`;
        }

        if (emaLine && emaValues.length > 0) {
            emaLine.style.animation = 'maFloat 18s ease-in-out infinite 2s';

            emaLine.style.background = `linear-gradient(90deg, 
                rgba(0, 255, 255, 0) 0%, 
                rgba(0, 255, 255, 0.8) 50%, 
                rgba(0, 255, 255, 0) 100%)`;
        }
    }

    showCandleTooltip(candle, index, element) {
        // Remove existing tooltip
        this.hideCandleTooltip();

        // Create tooltip
        const tooltip = document.createElement('div');
        tooltip.className = 'candle-tooltip';
        tooltip.innerHTML = `
            <div class="tooltip-header">
                <span>Candle ${index + 1}</span>
                <span class="${candle.isGreen ? 'positive' : 'negative'}">
                    ${candle.isGreen ? '▲' : '▼'} ${((candle.close - candle.open) / candle.open * 100).toFixed(2)}%
                </span>
            </div>
            <div class="tooltip-body">
                <div><span>Open:</span> $${candle.open.toFixed(2)}</div>
                <div><span>High:</span> $${candle.high.toFixed(2)}</div>
                <div><span>Low:</span> $${candle.low.toFixed(2)}</div>
                <div><span>Close:</span> $${candle.close.toFixed(2)}</div>
                <div><span>Volume:</span> ${candle.volume.toFixed(0)}M</div>
            </div>
        `;

        // Position tooltip
        const rect = element.getBoundingClientRect();
        tooltip.style.cssText = `
            position: fixed;
            top: ${rect.top - 150}px;
            left: ${rect.left}px;
            background: rgba(5, 5, 16, 0.95);
            border: 1px solid rgba(255, 255, 255, 0.15);
            border-radius: 8px;
            padding: 12px;
            color: white;
            font-size: 0.85rem;
            z-index: 1000;
            backdrop-filter: blur(10px);
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
            min-width: 180px;
        `;

        // Add tooltip styles
        const style = document.createElement('style');
        style.textContent = `
            .tooltip-header {
                display: flex;
                justify-content: space-between;
                margin-bottom: 8px;
                font-weight: 600;
                border-bottom: 1px solid rgba(255, 255, 255, 0.1);
                padding-bottom: 6px;
            }
            .tooltip-body div {
                display: flex;
                justify-content: space-between;
                margin: 4px 0;
            }
            .tooltip-body span {
                color: #b0b0d0;
            }
            .positive { color: #00ff88; }
            .negative { color: #ff5555; }
        `;

        document.head.appendChild(style);
        document.body.appendChild(tooltip);
        this.currentTooltip = tooltip;
    }

    hideCandleTooltip() {
        if (this.currentTooltip) {
            this.currentTooltip.remove();
            this.currentTooltip = null;
        }
    }

    updatePriceDisplay() {
        if (!this.elements.btcPrice || !this.elements.changeElement || !this.elements.volumeElement) return;

        // Small random fluctuation
        const fluctuation = (Math.random() - 0.5) * 50;
        this.currentPrice += fluctuation;

        // Update change percentage
        this.currentChange += (Math.random() - 0.5) * 0.05;

        // Keep change within reasonable bounds
        this.currentChange = Math.max(-10, Math.min(10, this.currentChange));

        // Format and update display
        const formattedPrice = `$${this.currentPrice.toFixed(2).replace(/\d(?=(\d{3})+\.)/g, '$&,')}`;
        const formattedChange = `${this.currentChange >= 0 ? '+' : ''}${this.currentChange.toFixed(2)}%`;
        const formattedVolume = `$${(42.8 + Math.random() * 2).toFixed(1)}B`;

        this.elements.btcPrice.textContent = formattedPrice;
        this.elements.changeElement.textContent = formattedChange;
        this.elements.volumeElement.textContent = formattedVolume;

        // Update color based on change
        if (this.currentChange >= 0) {
            this.elements.changeElement.className = 'overlay-value-pro positive';
        } else {
            this.elements.changeElement.className = 'overlay-value-pro negative';
        }

        // Update support/resistance levels based on current price
        this.updateSupportResistanceLevels();
    }

    updateSupportResistanceLevels() {
        const supportLine = document.querySelector('.indicator-line-pro.support');
        const resistanceLine = document.querySelector('.indicator-line-pro.resistance');

        if (supportLine && resistanceLine) {
            // Calculate levels relative to current price
            const supportPrice = this.currentPrice * 0.97; // 3% below current
            const resistancePrice = this.currentPrice * 1.03; // 3% above current

            // Update labels
            const supportLabel = supportLine.querySelector('.price-label-pro');
            const resistanceLabel = resistanceLine.querySelector('.price-label-pro');

            if (supportLabel) {
                supportLabel.textContent = `Support $${supportPrice.toFixed(0)}`;
            }

            if (resistanceLabel) {
                resistanceLabel.textContent = `Resistance $${resistancePrice.toFixed(0)}`;
            }

            // Slight animation for lines
            supportLine.style.transform = `translateY(${Math.sin(Date.now() / 2000) * 0.5}px)`;
            resistanceLine.style.transform = `translateY(${Math.sin(Date.now() / 2000 + 1) * 0.5}px)`;
        }
    }

    setupEventListeners() {
        // Timeframe button
        if (this.elements.timeframeBtn) {
            this.elements.timeframeBtn.addEventListener('click', () => this.changeTimeframe());
        }

        // Indicators button
        if (this.elements.indicatorsBtn) {
            this.elements.indicatorsBtn.addEventListener('click', () => this.toggleIndicators());
        }

        // Tools button
        if (this.elements.toolsBtn) {
            this.elements.toolsBtn.addEventListener('click', () => this.toggleDrawingTools());
        }

        // Reset button
        if (this.elements.resetBtn) {
            this.elements.resetBtn.addEventListener('click', () => this.resetChart());
        }

        // Fullscreen button
        if (this.elements.fullscreenBtn) {
            this.elements.fullscreenBtn.addEventListener('click', () => this.toggleFullscreen());
        }

        // Window resize
        window.addEventListener('resize', () => {
            setTimeout(() => this.renderChart(), 100);
        });
    }

    changeTimeframe() {
        const timeframes = [
            { text: '1D', period: 40 },
            { text: '1W', period: 30 },
            { text: '1M', period: 60 },
            { text: '1Y', period: 120 }
        ];

        const currentIndex = timeframes.findIndex(tf => tf.text === this.timeframe);
        const nextIndex = (currentIndex + 1) % timeframes.length;
        const nextTimeframe = timeframes[nextIndex];

        this.timeframe = nextTimeframe.text;
        this.elements.timeframeBtn.innerHTML = `<i class="fas fa-clock"></i> ${this.timeframe}`;

        // Show loading state
        if (this.elements.aiIndicator) {
            this.elements.aiIndicator.style.opacity = '0.7';
            this.elements.aiIndicator.querySelector('.ai-label-pro').innerHTML =
                `<i class="fas fa-sync fa-spin"></i> Loading ${this.timeframe} data...`;
        }

        // Simulate data loading
        setTimeout(() => {
            this.generateTimeframeData(nextTimeframe.period);
            this.renderChart();

            if (this.elements.aiIndicator) {
                this.elements.aiIndicator.style.opacity = '1';
                this.elements.aiIndicator.querySelector('.ai-label-pro').innerHTML =
                    `<i class="fas fa-brain"></i> AI Analyzing Market Trends`;
            }
        }, 800);
    }

    generateTimeframeData(period) {
        this.candlestickData = [];
        this.volumeData = [];

        let price = this.currentPrice;

        for (let i = 0; i < period; i++) {
            // Different volatility based on timeframe
            const volatility = this.timeframe === '1D' ? 800 :
                this.timeframe === '1W' ? 1200 :
                    this.timeframe === '1M' ? 2000 : 5000;

            const open = price;
            const change = (Math.random() - 0.5) * volatility;
            const close = open + change;
            const high = Math.max(open, close) + Math.random() * (volatility * 0.3);
            const low = Math.min(open, close) - Math.random() * (volatility * 0.3);
            const isGreen = close > open;

            this.candlestickData.push({
                open,
                high,
                low,
                close,
                isGreen,
                volume: Math.random() * 100 + 30
            });

            this.volumeData.push({
                value: Math.random() * 80 + 20,
                isGreen
            });

            price = close;
        }
    }

    toggleIndicators() {
        const legend = document.querySelector('.chart-legend-pro');
        const maLines = document.querySelector('.moving-average-pro');

        if (legend && maLines) {
            const isVisible = legend.style.display !== 'none';

            legend.style.display = isVisible ? 'none' : 'flex';
            maLines.style.opacity = isVisible ? '0' : '1';

            // Update button state
            this.elements.indicatorsBtn.classList.toggle('active', !isVisible);
        }
    }

    toggleDrawingTools() {
        // Simulate drawing tools activation
        this.elements.toolsBtn.classList.toggle('active');

        // Show/hide drawing tools UI
        const drawingTools = document.querySelector('.drawing-tools');
        if (!drawingTools) {
            this.createDrawingTools();
        } else {
            drawingTools.style.display = drawingTools.style.display === 'none' ? 'flex' : 'none';
        }
    }

    createDrawingTools() {
        const tools = document.createElement('div');
        tools.className = 'drawing-tools';
        tools.innerHTML = `
            <button class="drawing-tool" data-tool="line">
                <i class="fas fa-slash"></i> Line
            </button>
            <button class="drawing-tool" data-tool="rectangle">
                <i class="fas fa-square"></i> Rectangle
            </button>
            <button class="drawing-tool" data-tool="fibonacci">
                <i class="fas fa-wave-square"></i> Fibonacci
            </button>
            <button class="drawing-tool" data-tool="clear">
                <i class="fas fa-trash"></i> Clear
            </button>
        `;

        tools.style.cssText = `
            position: absolute;
            top: 60px;
            right: 15px;
            background: rgba(5, 5, 16, 0.95);
            border: 1px solid rgba(255, 255, 255, 0.15);
            border-radius: 10px;
            padding: 10px;
            display: flex;
            flex-direction: column;
            gap: 8px;
            z-index: 100;
            backdrop-filter: blur(10px);
        `;

        document.querySelector('.chart-container-pro').appendChild(tools);
    }

    resetChart() {
        // Show reset animation
        if (this.elements.aiIndicator) {
            this.elements.aiIndicator.style.opacity = '0.7';
            this.elements.aiIndicator.querySelector('.ai-label-pro').innerHTML =
                `<i class="fas fa-sync fa-spin"></i> Resetting chart...`;
        }

        // Reset to initial state
        setTimeout(() => {
            this.currentPrice = 68420.50;
            this.currentChange = 3.45;
            this.timeframe = '1D';

            if (this.elements.timeframeBtn) {
                this.elements.timeframeBtn.innerHTML = `<i class="fas fa-clock"></i> 1D`;
            }

            this.generateInitialData();
            this.renderChart();
            this.updatePriceDisplay();

            if (this.elements.aiIndicator) {
                this.elements.aiIndicator.style.opacity = '1';
                this.elements.aiIndicator.querySelector('.ai-label-pro').innerHTML =
                    `<i class="fas fa-brain"></i> AI Analyzing Market Trends`;
            }
        }, 600);
    }

    toggleFullscreen() {
        const chartContainer = document.querySelector('.chart-container-pro');

        if (!document.fullscreenElement) {
            chartContainer.requestFullscreen().catch(err => {
                console.error(`Error attempting to enable fullscreen: ${err.message}`);
            });
            this.elements.fullscreenBtn.innerHTML = '<i class="fas fa-compress"></i>';
        } else {
            document.exitFullscreen();
            this.elements.fullscreenBtn.innerHTML = '<i class="fas fa-expand"></i>';
        }
    }

    startPriceUpdates() {
        // Update price every 3 seconds
        this.priceUpdateInterval = setInterval(() => {
            this.updatePriceDisplay();
        }, 3000);

        // Initial update
        this.updatePriceDisplay();
    }

    startChartAnimations() {
        // Animate AI indicator
        if (this.elements.aiIndicator) {
            setInterval(() => {
                const pulse = this.elements.aiIndicator.querySelector('.ai-pulse-pro');
                if (pulse) {
                    pulse.style.animation = 'none';
                    setTimeout(() => {
                        pulse.style.animation = 'aiPulse 2s infinite';
                    }, 10);
                }
            }, 4000);
        }

        // Animate grid lines
        const gridLines = document.querySelectorAll('.grid-line-pro');
        gridLines.forEach((line, index) => {
            line.style.animation = `gridPulse ${8 + index}s ease-in-out infinite`;
        });

        // Add CSS animations if not already present
        this.addChartAnimations();
    }

    addChartAnimations() {
        const style = document.createElement('style');
        style.textContent = `
            @keyframes candleAppear {
                0% {
                    transform: scaleY(0);
                    opacity: 0;
                }
                100% {
                    transform: scaleY(1);
                    opacity: 1;
                }
            }
            
            @keyframes volumeAppear {
                0% {
                    transform: scaleY(0);
                    opacity: 0;
                }
                100% {
                    transform: scaleY(1);
                    opacity: 1;
                }
            }
            
            @keyframes maFloat {
                0%, 100% {
                    transform: translateX(0);
                }
                50% {
                    transform: translateX(20px);
                }
            }
            
            @keyframes aiPulse {
                0%, 100% {
                    transform: scale(1);
                    box-shadow: 0 0 0 0 rgba(0, 136, 255, 0.7);
                }
                50% {
                    transform: scale(1.1);
                }
                70% {
                    box-shadow: 0 0 0 10px rgba(0, 136, 255, 0);
                }
            }
            
            @keyframes gridPulse {
                0%, 100% {
                    opacity: 0.05;
                }
                50% {
                    opacity: 0.1;
                }
            }
            
            .chart-tool-btn-pro.active {
                background: rgba(0, 136, 255, 0.3);
                border-color: #0088ff;
                color: #00ffff;
            }
        `;

        document.head.appendChild(style);
    }

    destroy() {
        // Clean up intervals
        if (this.priceUpdateInterval) {
            clearInterval(this.priceUpdateInterval);
        }

        // Remove event listeners
        // (In a real implementation, you'd need to store references to bound functions)
    }
}

// Initialize chart when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Wait a bit for everything to load
    setTimeout(() => {
        if (document.getElementById('candlesticks')) {
            window.tradingChart = new TradingChart();

            // Animate indicator lines on load
            const indicatorLines = document.querySelectorAll('.indicator-line-pro');
            indicatorLines.forEach((line, index) => {
                line.style.opacity = '0';
                setTimeout(() => {
                    line.style.transition = 'opacity 0.8s ease';
                    line.style.opacity = '1';
                }, 500 + (index * 300));
            });
        }
    }, 500);
});

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
    module.exports = TradingChart;
}