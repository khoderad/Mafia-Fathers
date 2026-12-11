# Mafia Fathers — Unity 6 / URP Android project

This is the native Android rendering track. The older web prototype is kept separate and is not the target renderer.

## Target
- Unity 6 LTS
- Universal Render Pipeline (URP)
- Android ARM64, landscape
- Vulkan first, OpenGL ES fallback to be configured after device testing
- Real-time 3D meshes, PBR materials, shadows, LOD and instancing

## Open
Open this `unity/` folder in Unity Hub. On first editor load, the setup helper creates/assigns a URP asset and configures the Android target. Open `Assets/Scenes/Main.unity` and press Play.

## Stage 1
The first scene is a rendering benchmark: island ground, road grid, a park prototype, several building blockouts, and a detailed mesh-building prototype. It is not yet the complete city and does not replace the existing city/plot data.

## Preview
Use Unity Editor Play Mode for iteration and a native Android APK on a physical Android phone for the real graphics/performance check. Browser previews are not the quality target.
