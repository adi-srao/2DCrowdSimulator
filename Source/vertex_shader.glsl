attribute vec2 a_position;
attribute vec4 a_colour;
uniform mat3 u_modelViewMatrix;
varying vec4 v_colour;

void main() {
    //vec3 used for homogenous coordinate system
    vec3 transformedPosition = u_modelViewMatrix * vec3(a_position, 1.0);
    gl_Position = vec4(transformedPosition.xy, 0.0, 1.0);
    
    //Passing vertex color to the fragment shader
    v_colour = a_colour;
}
