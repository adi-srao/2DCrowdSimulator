precision mediump float;
varying vec4 v_colour;

void main() {
    //Set fragment colour to vertex colour
    gl_FragColor = v_colour;
}
