# Mafia Fathers — Native Android 3D

This folder is the native Godot project. The existing web prototype remains untouched.

## Engine
- Godot 4.x
- Mobile renderer (Vulkan on supported Android devices)
- Landscape-first 3D city scene
- Procedural MeshInstance3D blockout for the first renderer/asset benchmark

## Open
Open this folder in the native Godot editor and run `scenes/main.tscn`.

The Godot Web Editor can be used for a quick compatibility-only preview, but it is preliminary, cannot export Android builds, and does not represent the Mobile renderer's final quality. Use a native Godot editor and an Android device/emulator for the real target preview.

## Current scope
This is stage 1: native 3D project foundation and a small Mesh prototype scene. The established city map, parcel data, multiplayer and economy systems are not yet connected to this project.
