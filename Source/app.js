let gl, canvas, program

let points = []
let edges = []

let triangles = []
let triangleEdges = []

let obstacles = []
let obstacleEdges = []

let people = []

let selectedObstacle = null
let selectedPerson = null
let TARGET_DENSITY = 3
let NUM_VERTICES = 60
let NUM_PEOPLE = 150
const colors = { 
    CORRECT: [0, 255, 0, 0.3], 
    OVERPOP: [255, 0, 0, 0.3], 
    UNDERPOP: [0, 0, 255, 0.3] 
}

const MODES = { 
    SELECT: 'SELECT', 
    ROTATE: 'ROTATE', 
    TRANSLATE: 'TRANSLATE', 
    SCALE: 'SCALE', 
    DELETE: 'DELETE'
}
let currentMode = MODES.SELECT

class Point {
    constructor(x, y) {
        this.x = x;
        this.y = y;
    }

    distance(p) {
        return Math.sqrt((this.x - p.x)**2 + (this.y - p.y)**2);
    }
}

class Shape {
    constructor() {
        // Base class
    }
}

class Edge extends Shape {
    constructor(p1, p2) {
        super();
        this.p1 = p1;
        this.p2 = p2;
    }

    is_intersecting(e) {
        const d1x = this.p2.x - this.p1.x;
        const d1y = this.p2.y - this.p1.y;
        const d2x = e.p2.x - e.p1.x;
        const d2y = e.p2.y - e.p1.y;
        
        const det = d1x * d2y - d1y * d2x;
        
        if (Math.abs(det) < 0.0001) {
            return false;
        }
        
        const dx = e.p1.x - this.p1.x;
        const dy = e.p1.y - this.p1.y;
        
        const t = (dx * d2y - dy * d2x) / det;
        const u = (dx * d1y - dy * d1x) / det;
        
        return t > 0 && t < 1 && u > 0 && u < 1;
    }
}

class Triangle extends Shape {
    constructor(p1, p2, p3) {
        super();
        this.p1 = p1;
        this.p2 = p2;
        this.p3 = p3;
    }

    is_interior(point) {
        const A = Math.abs((this.p2.x - this.p1.x) * (this.p3.y - this.p1.y) - 
                          (this.p3.x - this.p1.x) * (this.p2.y - this.p1.y)) * 0.5;
        const A1 = Math.abs((this.p1.x - point.x) * (this.p2.y - point.y) - 
                           (this.p2.x - point.x) * (this.p1.y - point.y)) * 0.5;
        const A2 = Math.abs((this.p2.x - point.x) * (this.p3.y - point.y) - 
                           (this.p3.x - point.x) * (this.p2.y - point.y)) * 0.5;
        const A3 = Math.abs((this.p3.x - point.x) * (this.p1.y - point.y) - 
                           (this.p1.x - point.x) * (this.p3.y - point.y)) * 0.5;
        return Math.abs(A - (A1 + A2 + A3)) < 0.001;
    }

    get_centre() {
        return new Point(
            (this.p1.x + this.p2.x + this.p3.x) / 3, 
            (this.p1.y + this.p2.y + this.p3.y) / 3
        );
    }

    area() {
        return Math.abs((this.p2.x - this.p1.x) * (this.p3.y - this.p1.y) - 
                       (this.p3.x - this.p1.x) * (this.p2.y - this.p1.y)) * 0.5;
    }
}

class Obstacle extends Shape {
    constructor(p1, p2, p3, p4) {
        super();
        this.p1 = p1;
        this.p2 = p2;
        this.p3 = p3;
        this.p4 = p4;
    }

    is_interior(point) {
        const t1 = new Triangle(this.p1, this.p2, this.p3);
        const t2 = new Triangle(this.p1, this.p3, this.p4);
        return (t1.is_interior(point) || t2.is_interior(point));
    }

    get_centre() {
        return new Point(
            (this.p1.x + this.p2.x + this.p3.x + this.p4.x) / 4, 
            (this.p1.y + this.p2.y + this.p3.y + this.p4.y) / 4
        );
    }
}

function generateVertices() {
    points = [];
    
    //Boundary rectangle is the same as the entire canvas
    points.push(new Point(-1, -1));  
    points.push(new Point(1, -1));   
    points.push(new Point(1, 1));    
    points.push(new Point(-1, 1));   
    
    //Generate NUM_VERTICES vertices randomly within the bounds such that each point is at least 0.3 units away from any other point
    const numInteriorPoints = NUM_VERTICES - 4;
    
    for (let i = 0; i < numInteriorPoints; i++) {
        let validPoint = false;
        let newPoint;
        let attempts = 0;
        
        while (!validPoint && attempts < 100) {
            const x = -0.7 + Math.random() * 1.4;
            const y = -0.7 + Math.random() * 1.4;
            newPoint = new Point(x, y);
            
            validPoint = true;
            for (let p of points) {
                if (newPoint.distance(p) < 0.3) {
                    validPoint = false;
                    break;
                }
            }
            attempts++;
        }
        
        if (validPoint) {
            points.push(newPoint);
        }
    }    
}

function generateObstacle() {
    // Create a rectangular obstacle 
    const width = 0.3;
    const height = 0.2;
    const centerX = 0;
    const centerY = 0;
    
    const p1 = new Point(centerX - width/2, centerY - height/2);
    const p2 = new Point(centerX + width/2, centerY - height/2);
    const p3 = new Point(centerX + width/2, centerY + height/2);
    const p4 = new Point(centerX - width/2, centerY + height/2);
    
    // Add obstacle corners to points array
    points.push(p1, p2, p3, p4);
    
    const obstacle = new Obstacle(p1, p2, p3, p4);
    obstacles.push(obstacle);
    
    // Create obstacle edges
    obstacleEdges.push(new Edge(p1, p2));
    obstacleEdges.push(new Edge(p2, p3));
    obstacleEdges.push(new Edge(p3, p4));
    obstacleEdges.push(new Edge(p4, p1));
}

function simpleTriangulation() {
    triangles = [];
    triangleEdges = [];
    
    // Triangulate from each corner to adjacent corners and center points
    
    const boundaryIndices = [0, 1, 2, 3]; 
    
    // Starting triangulation from boundary points
    for (let i = 0; i < points.length - 2; i++) {
        for (let j = i + 1; j < points.length - 1; j++) {
            for (let k = j + 1; k < points.length; k++) {
                const tri = new Triangle(points[i], points[j], points[k]);
                
                // Choose triangles with reasonable area
                const area = tri.area();
                if (area < 0.01 || area > 0.5) continue;
                
                // Check if triangle is valid 
                let valid = true;
                
                // Check for points inside triangle
                for (let p = 0; p < points.length; p++) {
                    if (p !== i && p !== j && p !== k) {
                        if (tri.is_interior(points[p])) {
                            valid = false;
                            break;
                        }
                    }
                }
                
                // Check if triangle center is inside obstacle
                if (valid && obstacles.length > 0) {
                    const triCenter = tri.get_centre();
                    for (let obs of obstacles) {
                        if (obs.is_interior(triCenter)) {
                            valid = false;
                            break;
                        }
                    }
                }
                
                // Check if any edges intersect with obstacle edges
                if (valid && obstacleEdges.length > 0) {
                    const e1 = new Edge(tri.p1, tri.p2);
                    const e2 = new Edge(tri.p2, tri.p3);
                    const e3 = new Edge(tri.p3, tri.p1);
                    
                    for (let obsEdge of obstacleEdges) {
                        if (e1.is_intersecting(obsEdge) || 
                            e2.is_intersecting(obsEdge) || 
                            e3.is_intersecting(obsEdge)) {
                            valid = false;
                            break;
                        }
                    }
                }
                
                if (valid) {
                    triangles.push(tri);
                }
            }
        }
    }
}

function generatePeople() {
    people = [];
    
    // Generate a NUM_PEOPLE people randomly within the boundaries
    let attempts = 0;
    const maxAttempts = NUM_PEOPLE * 10;
    
    while (people.length < NUM_PEOPLE && attempts < maxAttempts) {
        const x = -0.85 + Math.random() * 1.7;
        const y = -0.85 + Math.random() * 1.7;
        const person = new Point(x, y);
        
        let validPosition = false;
        // Check if in any triangle
        for (let tri of triangles) {
            if (tri.is_interior(person)) {
                validPosition = true;
                break;
            }
        }
        // Check if not in obstacle
        if (validPosition) {
            for (let obs of obstacles) {
                if (obs.is_interior(person)) {
                    validPosition = false;
                    break;
                }
            }
        }
        if (validPosition) {
            people.push(person);
        }
        
        attempts++;
    }
}

function initWebGL() {
    canvas = document.getElementById('gl-canvas');
    gl = canvas.getContext('webgl');
    
    if (!gl) {
        alert('WebGL not supported');
        return;
    }
    
    // Vertex shader
    const vertexShaderSource = `
        attribute vec2 a_position;
        void main() {
            gl_Position = vec4(a_position, 0.0, 1.0);
            gl_PointSize = 5.0;
        }
    `;
    
    // Fragment shader
    const fragmentShaderSource = `
        precision mediump float;
        uniform vec4 u_color;
        void main() {
            gl_FragColor = u_color;
        }
    `;
    
    const vertexShader = compileShader(gl, gl.VERTEX_SHADER, vertexShaderSource);
    const fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, fragmentShaderSource);
    program = createProgram(gl, vertexShader, fragmentShader);
    
    gl.useProgram(program);
    gl.clearColor(1.0, 1.0, 1.0, 1.0);
}

function render() {
    gl.clear(gl.COLOR_BUFFER_BIT);
    
    const positionLocation = gl.getAttribLocation(program, 'a_position');
    const colorLocation = gl.getUniformLocation(program, 'u_color');
    
    // Draw triangles with color coding
    for (let tri of triangles) {
        const vertices = new Float32Array([
            tri.p1.x, tri.p1.y,
            tri.p2.x, tri.p2.y,
            tri.p3.x, tri.p3.y
        ]);
        
        // Count people in triangle
        let count = 0;
        for (let person of people) {
            if (tri.is_interior(person)) count++;
        }
        
        // Determine color
        let color;
        if (count === TARGET_DENSITY) {
            color = [0, 1, 0, 0.3]; // Green
        } else if (count > TARGET_DENSITY) {
            color = [1, 0, 0, 0.3]; // Red
        } else {
            color = [0, 0, 1, 0.3]; // Blue
        }
        
        const buffer = createBuffer(gl, vertices);
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);
        gl.enableVertexAttribArray(positionLocation);
        
        gl.uniform4fv(colorLocation, color);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    
    // Draw triangle edges
    gl.uniform4fv(colorLocation, [0.7, 0.7, 0.7, 1.0]);
    for (let tri of triangles) {
        const vertices = new Float32Array([
            tri.p1.x, tri.p1.y,
            tri.p2.x, tri.p2.y,
            tri.p2.x, tri.p2.y,
            tri.p3.x, tri.p3.y,
            tri.p3.x, tri.p3.y,
            tri.p1.x, tri.p1.y
        ]);
        
        const buffer = createBuffer(gl, vertices);
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);
        gl.enableVertexAttribArray(positionLocation);
        gl.drawArrays(gl.LINES, 0, 6);
    }
    
    // Draw obstacle
    if (obstacles.length > 0) {
        const obs = obstacles[0];
        const vertices = new Float32Array([
            obs.p1.x, obs.p1.y,
            obs.p2.x, obs.p2.y,
            obs.p2.x, obs.p2.y,
            obs.p3.x, obs.p3.y,
            obs.p3.x, obs.p3.y,
            obs.p4.x, obs.p4.y,
            obs.p4.x, obs.p4.y,
            obs.p1.x, obs.p1.y
        ]);
        
        const buffer = createBuffer(gl, vertices);
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);
        gl.enableVertexAttribArray(positionLocation);
        
        gl.uniform4fv(colorLocation, [0.6, 0.4, 0.2, 1.0]);
        gl.drawArrays(gl.LINES, 0, 8);
    }
    
    // Draw people as black dots
    if (people.length > 0) {
        const vertices = new Float32Array(people.length * 2);
        for (let i = 0; i < people.length; i++) {
            vertices[i * 2] = people[i].x;
            vertices[i * 2 + 1] = people[i].y;
        }
        
        const buffer = createBuffer(gl, vertices);
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);
        gl.enableVertexAttribArray(positionLocation);
        
        gl.uniform4fv(colorLocation, [0, 0, 0, 1]);
        gl.drawArrays(gl.POINTS, 0, people.length);
    }
}

// Initialize and run
window.onload = function() {
    initWebGL();
    generateVertices();
    generateObstacle();
    simpleTriangulation();
    generatePeople();
    setupEventListeners();
    render();
};