function screenToWorld(canvas, screenX, screenY) {
    const rect = canvas.getBoundingClientRect();
    
    const canvasX = screenX - rect.left;
    const canvasY = screenY - rect.top;
    
    const clipX = (canvasX / canvas.width) * 2 - 1;
    const clipY = -((canvasY / canvas.height) * 2 - 1);
    
    return new Point(clipX, clipY);
}

function compileShader(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error('Shader compilation error:', gl.getShaderInfoLog(shader));
        gl.deleteShader(shader);
        return null;
    }
    
    return shader;
}

function createProgram(gl, vertexShader, fragmentShader) {
    const program = gl.createProgram();
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);
    
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        console.error('Program linking error:', gl.getProgramInfoLog(program));
        gl.deleteProgram(program);
        return null;
    }
    
    return program;
}

function createBuffer(gl, data, usage = gl.STATIC_DRAW) {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, usage);
    return buffer;
}

function rotatePoint(point, center, angle) {
    // Rotate a point around a center by angle (in radians)
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    
    const dx = point.x - center.x;
    const dy = point.y - center.y;
    
    return new Point(
        center.x + dx * cos - dy * sin,
        center.y + dx * sin + dy * cos
    );
}

function scalePoint(point, center, scaleX, scaleY) {
    // Scale a point relative to a center
    const dx = point.x - center.x;
    const dy = point.y - center.y;
    
    return new Point(
        center.x + dx * scaleX,
        center.y + dy * scaleY
    );
}

function translatePoint(point, dx, dy) {
    // Translate a point by dx, dy
    return new Point(point.x + dx, point.y + dy);
}

function findNearestPoint(targetPoint, pointsList, excludeIndices = []) {
    // Find the nearest point in pointsList to targetPoint
    let nearestPoint = null;
    let minDistance = Infinity;
    
    for (let i = 0; i < pointsList.length; i++) {
        if (excludeIndices.includes(i)) continue;
        
        const dist = targetPoint.distance(pointsList[i]);
        if (dist < minDistance) {
            minDistance = dist;
            nearestPoint = pointsList[i];
        }
    }
    
    return nearestPoint;
}

function findClosestPointOnCanvas(x, y, pointsList, threshold = 0.05) {
    // Find the closest point to screen coordinates within threshold
    const worldPoint = new Point(x, y);
    let closestPoint = null;
    let minDistance = threshold;
    
    for (let point of pointsList) {
        const dist = worldPoint.distance(point);
        if (dist < minDistance) {
            minDistance = dist;
            closestPoint = point;
        }
    }
    
    return closestPoint;
}

function isObstacleClicked(worldX, worldY, obstacle, threshold = 0.1) {
    // Check if a click is near the obstacle center or inside it
    const center = obstacle.get_centre();
    const clickPoint = new Point(worldX, worldY);
    return clickPoint.distance(center) < threshold || obstacle.is_interior(clickPoint);
}

function clamp(value, min, max) {
    // Clamp a value between min and max
    return Math.min(Math.max(value, min), max);
}

function lerp(a, b, t) {
    // Linear interpolation between a and b
    return a + (b - a) * t;
}

function degreesToRadians(degrees) {
    return degrees * Math.PI / 180;
}

function radiansToDegrees(radians) {
    return radians * 180 / Math.PI;
}

//Event handling for interaction modes
let isDragging = false;
let dragStartPos = null;
let lastMousePos = null;
let rotationAngle = 0;
let scaleFactorX = 1.0;
let scaleFactorY = 1.0;

function setupEventListeners() {
    // Keyboard event listener for mode selection
    document.addEventListener('keydown', handleKeyPress);
    
    // Mouse event listeners
    canvas.addEventListener('mousedown', handleMouseDown);
    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('mouseup', handleMouseUp);
    canvas.addEventListener('mouseleave', handleMouseUp);
    
}

function handleKeyPress(event) {
    const key = event.key.toLowerCase();
    
    switch(key) {
        case 's':
            currentMode = MODES.SELECT;
            break;
        case 'r':
            currentMode = MODES.ROTATE;
            break;
        case 't':
            currentMode = MODES.TRANSLATE;
            break;
        case 'c':
            currentMode = MODES.SCALE;
            break;
        case 'g':
            //Regenerate everything
            generateVertices();
            generateObstacle();
            simpleTriangulation();
            generatePeople();
            render();
            break;
    }
    
}

function handleMouseDown(event) {
    const worldPos = screenToWorld(canvas, event.clientX, event.clientY);
    
    if (currentMode === MODES.SELECT) {
        // Select obstacle or person
        if (obstacles.length > 0 && isObstacleClicked(worldPos.x, worldPos.y, obstacles[0])) {
            selectedObstacle = obstacles[0];
            selectedPerson = null;
        } else {
            // Try to select a person
            const person = findClosestPointOnCanvas(worldPos.x, worldPos.y, people, 0.03);
            if (person) {
                selectedPerson = person;
                selectedObstacle = null;
            } else {
                selectedObstacle = null;
                selectedPerson = null;
            }
        }
        render();
    } 
    else if (currentMode === MODES.TRANSLATE || currentMode === MODES.ROTATE || currentMode === MODES.SCALE) {
        if (selectedObstacle) {
            isDragging = true;
            dragStartPos = worldPos;
            lastMousePos = worldPos;
        }
    }
}

function handleMouseMove(event) {
    if (!isDragging || !selectedObstacle) return;
    
    const worldPos = screenToWorld(canvas, event.clientX, event.clientY);
    const center = selectedObstacle.get_centre();
    
    if (currentMode === MODES.TRANSLATE) {
        // Translate obstacle
        const dx = worldPos.x - lastMousePos.x;
        const dy = worldPos.y - lastMousePos.y;
        
        // Update the actual point objects in place
        selectedObstacle.p1.x += dx;
        selectedObstacle.p1.y += dy;
        selectedObstacle.p2.x += dx;
        selectedObstacle.p2.y += dy;
        selectedObstacle.p3.x += dx;
        selectedObstacle.p3.y += dy;
        selectedObstacle.p4.x += dx;
        selectedObstacle.p4.y += dy;
        
        // Update obstacle edges
        updateObstacleEdges();
        
        // Retriangulate
        simpleTriangulation();
        
        lastMousePos = worldPos;
        render();
    }
    else if (currentMode === MODES.ROTATE) {
        // Rotate obstacle around its center
        const angle = degreesToRadians(2); // Rotate by 2 degrees per movement
        
        // Rotate each point in place
        const newP1 = rotatePoint(selectedObstacle.p1, center, angle);
        const newP2 = rotatePoint(selectedObstacle.p2, center, angle);
        const newP3 = rotatePoint(selectedObstacle.p3, center, angle);
        const newP4 = rotatePoint(selectedObstacle.p4, center, angle);
        
        selectedObstacle.p1.x = newP1.x;
        selectedObstacle.p1.y = newP1.y;
        selectedObstacle.p2.x = newP2.x;
        selectedObstacle.p2.y = newP2.y;
        selectedObstacle.p3.x = newP3.x;
        selectedObstacle.p3.y = newP3.y;
        selectedObstacle.p4.x = newP4.x;
        selectedObstacle.p4.y = newP4.y;
        
        // Update obstacle edges
        updateObstacleEdges();
        
        // Retriangulate
        simpleTriangulation();
        
        render();
    }
    else if (currentMode === MODES.SCALE) {
        // Scale obstacle
        const dy = worldPos.y - lastMousePos.y;
        const scaleDelta = 1.0 + dy * 0.5;
        
        // Scale each point in place
        const newP1 = scalePoint(selectedObstacle.p1, center, scaleDelta, scaleDelta);
        const newP2 = scalePoint(selectedObstacle.p2, center, scaleDelta, scaleDelta);
        const newP3 = scalePoint(selectedObstacle.p3, center, scaleDelta, scaleDelta);
        const newP4 = scalePoint(selectedObstacle.p4, center, scaleDelta, scaleDelta);
        
        selectedObstacle.p1.x = newP1.x;
        selectedObstacle.p1.y = newP1.y;
        selectedObstacle.p2.x = newP2.x;
        selectedObstacle.p2.y = newP2.y;
        selectedObstacle.p3.x = newP3.x;
        selectedObstacle.p3.y = newP3.y;
        selectedObstacle.p4.x = newP4.x;
        selectedObstacle.p4.y = newP4.y;
        
        // Update obstacle edges
        updateObstacleEdges();
        
        // Retriangulate
        simpleTriangulation();
        
        lastMousePos = worldPos;
        render();
    }
}

function handleMouseUp(event) {
    isDragging = false;
    dragStartPos = null;
    lastMousePos = null;
}

function updateObstacleEdges() {
    if (obstacles.length === 0) return;
    
    const obs = obstacles[0];
    obstacleEdges = [
        new Edge(obs.p1, obs.p2),
        new Edge(obs.p2, obs.p3),
        new Edge(obs.p3, obs.p4),
        new Edge(obs.p4, obs.p1)
    ];
}