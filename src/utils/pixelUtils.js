    /**
     * Utility functions for pixel-level manipulation, chroma keying, and hole detection
     */

    // Helper convert Hex to RGB
    function hexToRgb(hex) {
    let cleanHex = hex.replace('#', '');
    if (cleanHex.length === 3) {
        cleanHex = cleanHex.split('').map(c => c + c).join('');
    }
    const num = parseInt(cleanHex, 16);
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
    }

    /**
     * Get RGBA color at specific (x, y) coordinates from an image/canvas
     */
    export function getPixelColor(imageOrCanvas, x, y) {
    try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = imageOrCanvas.width || imageOrCanvas.naturalWidth || 100;
        canvas.height = imageOrCanvas.height || imageOrCanvas.naturalHeight || 100;

        ctx.drawImage(imageOrCanvas, 0, 0);
        const pixel = ctx.getImageData(x, y, 1, 1).data;

        return {
        r: pixel[0],
        g: pixel[1],
        b: pixel[2],
        a: pixel[3],
        hex: `#${((1 << 24) + (pixel[0] << 16) + (pixel[1] << 8) + pixel[2]).toString(16).slice(1)}`
        };
    } catch (err) {
        console.error('Failed to get pixel color:', err);
        return { r: 255, g: 255, b: 255, a: 255, hex: '#ffffff' };
    }
    }

    /**
     * Get RGBA color from an ImageData object directly at (x, y)
     */
    export function getPixelColorFromImageData(imageData, x, y) {
    const px = Math.floor(x);
    const py = Math.floor(y);
    const index = (py * imageData.width + px) * 4;
    const data = imageData.data;

    return {
        r: data[index],
        g: data[index + 1],
        b: data[index + 2],
        a: data[index + 3]
    };
    }

    /**
     * Remove color from ImageData buffer in-place (Fast & Sync)
     */
    export function removeColorFromImageData(imageData, targetColor, tolerance = 30) {
    const data = imageData.data;
    const { r: targetR, g: targetG, b: targetB } = targetColor;
    const toleranceSq = tolerance * tolerance;

    for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];

        const distSq = (r - targetR) ** 2 + (g - targetG) ** 2 + (b - targetB) ** 2;

        if (distSq <= toleranceSq) {
        data[i + 3] = 0; // Make transparent
        }
    }

    return imageData;
    }

    /**
     * Remove selected color within tolerance (Chroma Key / Manual Color Keying via URL/Image element)
     */
    export async function removeColorByTolerance(imageSource, targetColor, tolerance = 30) {
    return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = img.width;
        canvas.height = img.height;

        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;

        const [targetR, targetG, targetB] = typeof targetColor === 'string'
            ? hexToRgb(targetColor)
            : [targetColor.r, targetColor.g, targetColor.b];

        const toleranceSq = tolerance * tolerance;

        for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];

            const distSq = (r - targetR) ** 2 + (g - targetG) ** 2 + (b - targetB) ** 2;

            if (distSq <= toleranceSq) {
            data[i + 3] = 0; // Make transparent
            }
        }

        ctx.putImageData(imageData, 0, 0);
        resolve(canvas.toDataURL('image/png'));
        };

        img.onerror = () => resolve(imageSource);
        img.src = typeof imageSource === 'string' ? imageSource : imageSource.src;
    });
    }

    /**
     * Automatically detect transparent regions (holes) in frame image
     */
    export async function detectTransparentHoles(imageSource) {
    return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const w = img.width;
        const h = img.height;
        canvas.width = w;
        canvas.height = h;

        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;

        const grid = [];
        for (let y = 0; y < h; y++) {
            grid[y] = [];
            for (let x = 0; x < w; x++) {
            const alpha = data[(y * w + x) * 4 + 3];
            grid[y][x] = alpha < 10 ? 1 : 0;
            }
        }

        const visited = Array.from({ length: h }, () => new Array(w).fill(false));
        const holes = [];

        for (let y = 0; y < h; y += 4) {
            for (let x = 0; x < w; x += 4) {
            if (grid[y][x] === 1 && !visited[y][x]) {
                let minX = x, maxX = x, minY = y, maxY = y;
                const queue = [[x, y]];
                visited[y][x] = true;
                let count = 0;

                while (queue.length > 0 && count < 8000) {
                const [currX, currY] = queue.pop();
                count++;

                if (currX < minX) minX = currX;
                if (currX > maxX) maxX = currX;
                if (currY < minY) minY = currY;
                if (currY > maxY) maxY = currY;

                const neighbors = [
                    [currX + 4, currY], [currX - 4, currY],
                    [currX, currY + 4], [currX, currY - 4]
                ];

                for (const [nx, ny] of neighbors) {
                    if (nx >= 0 && nx < w && ny >= 0 && ny < h && grid[ny][nx] === 1 && !visited[ny][nx]) {
                    visited[ny][nx] = true;
                    queue.push([nx, ny]);
                    }
                }
                }

                const boxW = maxX - minX;
                const boxH = maxY - minY;

                if (boxW > w * 0.05 && boxH > h * 0.05) {
                holes.push({ x: minX, y: minY, width: boxW, height: boxH });
                }
            }
            }
        }

        resolve(holes);
        };

        img.onerror = () => resolve([]);
        img.src = typeof imageSource === 'string' ? imageSource : imageSource.src;
    });
    }