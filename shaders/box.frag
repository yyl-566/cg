#version 300 es
precision mediump float;

out vec4 FragColor;

uniform float ambientStrength, specularStrength, diffuseStrength, shininess;

in vec3 Normal;//法向量
in vec3 FragPos;//相机观察的片元位置
in vec2 TexCoord;//纹理坐标
in vec4 FragPosLightSpace;//光源观察的片元位置

uniform vec3 viewPos;//相机位置
uniform vec4 u_lightPosition; //光源位置	
uniform vec3 lightColor;//入射光颜色

uniform sampler2D diffuseTexture;
uniform sampler2D depthTexture;
uniform samplerCube cubeSampler;//盒子纹理采样器


float shadowCalculation(vec4 fragPosLightSpace, vec3 normal, vec3 lightDir)
{
    float shadow = 0.0;  //非阴影
    
    /*TODO3: 添加阴影计算，返回1表示是阴影，返回0表示非阴影*/
    // 执行透视除法，将坐标转换到[-1,1]范围
    vec3 projCoords = fragPosLightSpace.xyz / fragPosLightSpace.w;
    
    // 转换到[0,1]范围用于纹理采样
    projCoords = projCoords * 0.5 + 0.5;
    
    // 检查当前片段是否在光源视锥体内
    if(projCoords.z > 1.0 || projCoords.x < 0.0 || projCoords.x > 1.0 || 
       projCoords.y < 0.0 || projCoords.y > 1.0) {
        return 0.0; // 不在阴影贴图范围内的片段不算阴影
    }
    
    // 从深度纹理中获取最近的深度值
    float closestDepth = texture(depthTexture, projCoords.xy).r;
    
    // 获取当前片段的深度值
    float currentDepth = projCoords.z;
    
    // 添加阴影偏移量防止阴影失真
    float bias = max(0.05 * (1.0 - dot(normal, lightDir)), 0.005);
    
    // 检查当前片段是否在阴影中
    if(currentDepth - bias > closestDepth) {
        shadow = 1.0;
    }
    
    // 可选：PCF（百分比渐近过滤）用于柔化阴影边缘
    vec2 texelSize = 1.0 / vec2(textureSize(depthTexture, 0));
    for(int x = -1; x <= 1; ++x) {
        for(int y = -1; y <= 1; ++y) {
            float pcfDepth = texture(depthTexture, projCoords.xy + vec2(x, y) * texelSize).r;
            shadow += (currentDepth - bias > pcfDepth) ? 1.0 : 0.0;
        }
    }
    shadow /= 9.0;
    
    return shadow;
}       

void main()
{
    //采样纹理颜色
    vec3 TextureColor = texture(diffuseTexture, TexCoord).xyz;

    //计算光照颜色
    vec3 norm = normalize(Normal);
    vec3 lightDir;
    if(u_lightPosition.w == 1.0) 
        lightDir = normalize(u_lightPosition.xyz - FragPos);
    else lightDir = normalize(u_lightPosition.xyz);
    
    vec3 viewDir = normalize(viewPos - FragPos);
    vec3 reflectDir = reflect(-lightDir, norm);

    /*TODO2:根据phong shading方法计算ambient,diffuse,specular*/
    // 环境光分量
    vec3 ambient = ambientStrength * lightColor;
    
    // 漫反射分量
    float diff = max(dot(norm, lightDir), 0.0);
    vec3 diffuse = diffuseStrength * diff * lightColor;
    
    // 镜面反射分量（Phong模型）
    float spec = pow(max(dot(viewDir, reflectDir), 0.0), shininess);
    vec3 specular = specularStrength * spec * lightColor;
    
    // 使用Blinn-Phong模型（替代方案，效果更好）
    // vec3 halfDir = normalize(lightDir + viewDir);
    // float spec = pow(max(dot(norm, halfDir), 0.0), shininess);
    // vec3 specular = specularStrength * spec * lightColor;
  
    vec3 lightReflectColor = (ambient + diffuse + specular);

    //判定是否阴影，并对各种颜色进行混合
    float shadow = shadowCalculation(FragPosLightSpace, norm, lightDir);
    
    // 正确的颜色混合方式
    vec3 resultColor = (ambient + (1.0 - shadow) * (diffuse + specular)) * TextureColor;
    
    // 可选：添加环境光遮蔽效果
    // float ao = texture(depthTexture, TexCoord).r; // 如果使用AO贴图
    // resultColor *= ao;
    
    FragColor = vec4(resultColor, 1.0);
}
