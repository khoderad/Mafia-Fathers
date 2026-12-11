# Mafia Fathers — Unity 6 / URP Android project

This is the native Android rendering track. The older web prototype is kept separate and is not the target renderer.

## Target
- Unity 6.3 LTS (baseline: 6000.3.0f1)
- Universal Render Pipeline (URP)
- Android ARM64, landscape
- Vulkan first, OpenGL ES fallback (verify on a physical device)
- Real-time 3D meshes, materials, shadows, LOD and instancing

## Open the project
1. Install Unity Hub on Windows.
2. In Unity Hub, choose **Add > Add project from disk**.
3. Select the repository's `unity` folder (not the repository root).
4. Use Unity Editor version **6000.3.0f1** if available.
5. Let Unity finish importing packages. The first import can take several minutes.
6. Open `Assets/Scenes/Main.unity`.
7. If Unity asks to upgrade or resolve packages, stop and share a screenshot before accepting changes.

The editor setup helper is in `Assets/Editor/MFProjectSetup.cs`. After import, run **MF > Run Project Diagnostics**. The read-only checker reports missing project assets and common URP/Android configuration mismatches in the Console. It does not compile or render the scene. It attempts to create/assign a URP asset and configure Android player settings. This helper has not yet been verified in a running Unity Editor, so check the Console for errors after import. You can also run **MF > Initialize Android URP Project** from the menu.

## First visual check (Editor)
1. Open `Assets/Scenes/Main.unity`.
2. Open **Window > General > Console** and clear old messages.
3. Press **Play**.
4. Wait a few seconds for the procedural city to appear.
5. Use these keyboard shortcuts while the Game view is focused:
   - **F1** — city overview
   - **F2** — residential district
   - **F3** — industrial workshop
   - **F12** — request a 2× PNG screenshot
6. Press **Play** again to stop the scene.

If the view is blank, the scene does not start, or the Console shows red errors, take a screenshot of the Console and share it. Do not try random package or graphics setting changes; diagnose the first red error first.

## Screenshot location
The screenshot helper writes to Unity's `Application.persistentDataPath` and prints the full destination in the Console as:
`MF render screenshot requested: <path>`

On Windows Editor, this is normally under:
`%USERPROFILE%\\AppData\\LocalLow\\<CompanyName>\\<ProductName>\\`

The exact folder depends on the Unity Player company/product settings. Use the full path printed in the Console rather than guessing the folder. The screenshot is captured asynchronously; wait a moment after pressing F12 before checking the file.

## Android preview
Editor Play Mode is the first visual check, not a substitute for testing on a phone. After the Editor scene is confirmed:
1. Install Android Build Support, Android SDK & NDK Tools, and OpenJDK from Unity Hub.
2. In **File > Build Profiles**, select Android and switch platform.
3. Confirm the enabled scene is `Assets/Scenes/Main.unity`.
4. Build an APK and install it on a physical Android device.
5. Check rendering, touch controls, temperature and frame rate on the device before tuning quality.

Do not use a browser preview as the graphics benchmark. The current bootstrap is a visual prototype, not yet the complete 48-section city.

## Current prototype scope
The first scene creates an island, roads, a park prototype, building blockouts, a residential district and an industrial workshop. It is a rendering benchmark and does not replace the existing city/plot data or complete the 48-section map.

## Important validation status
The project files and setup instructions are committed, but the project has **not yet been opened, compiled, or rendered in Unity Editor**. No verified screenshot or Android APK exists yet. The first Unity Console result is needed before claiming a successful build.

## Build an Android APK with GitHub Actions
A Unity-specific workflow is available at `.github/workflows/unity-android-apk.yml`. It builds the current `unity/` project (not the legacy web/Capacitor app).

For a Unity Personal CI build, activate the free Personal license once in Unity Hub (Preferences > Licenses > Add > Get a free Personal license), then use the generated `Unity_lic.ulf` file. The Unity Editor does not need to be installed on the developer PC just to perform this license step. In GitHub repository Settings > Secrets and variables > Actions, add three repository secrets: `UNITY_LICENSE` (the full contents of the `.ulf` file), `UNITY_EMAIL` (Unity account email), and `UNITY_PASSWORD` (Unity account password). Never commit these values or paste them into issues/chat. Then open the repository's **Actions** tab, choose **Build MF Unity Android APK**, and select **Run workflow** on branch `unity-android`. The workflow validates that all three secrets exist, caches Unity imports, builds the native Unity project, verifies the APK file, and uploads the `Mafia-Fathers-Android-APK` artifact. If the build succeeds, download that artifact from the run.

The build entry point is `Assets/Editor/MFAndroidBuild.cs`; it targets Android ARM64, landscape, IL2CPP, and writes `Build/Android/MafiaFathers.apk`. A successful workflow run is required before an APK can be considered produced. The Unity project has not yet been compiled or validated in the Editor.

## Shared material system (stage 16)
Procedural city generators now use `Assets/Scripts/MFMaterialPalette.cs` to reuse materials with matching color, metallic and smoothness settings. This reduces duplicate runtime Material instances across the city. The palette is runtime-generated and does not require manual asset setup. It has not yet been profiled in Unity; visual appearance and memory impact still require an Editor/device check.

## Graphics stages 17-30 implementation notes
- **17 Commercial district:** mall, supermarket, retail row and cafe/restaurant generated in the eastern city blocks.
- **18 Civic buildings:** government hall and civic frontage.
- **19 Healthcare:** hospital block with glass entrance, roof services and ambulance bay.
- **20 Leisure/culture:** cultural center, public sculpture and arena.
- **21 Street detail:** street lamps, benches, planters, signs, bus stop and park fountain.
- **22 Skyline:** three landmark towers with podiums, facade fins, floor bands and roof crowns.
- **23 Vehicles:** a small set of stylized parked/traffic display vehicles. No pedestrians are generated.
- **24 Greenery:** additional trees, layered canopies, shrubs and planted medians.
- **25 Port:** existing harbor/shoreline work is intentionally left unchanged; no new port assets were added in this pass.
- **26 Lighting:** tri-light ambient environment and the existing directional daylight setup.
- **27 Reflections:** one low-resolution (64 px) realtime reflection probe, refreshed by script at startup.
- **28 Model optimization:** shared primitive/material helpers and far-distance silhouette LODs for major building groups.
- **29 Mobile optimization:** shared materials enable GPU instancing; existing adaptive quality profile remains in place. Small mesh details do not cast shadows.
- **30 Visual consistency:** all new districts use the shared MF material palette and the established warm stone / blue-glass city style.

These stages are committed as procedural runtime geometry. They have not yet been compiled or visually inspected in Unity Editor, and frame-time/memory improvements are not measured. The LOD silhouettes and realtime probe need a real scene/device pass before final tuning.
