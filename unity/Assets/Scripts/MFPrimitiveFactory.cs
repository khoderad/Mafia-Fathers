using UnityEngine;

public static class MFPrimitiveFactory
{
    public static GameObject Box(Transform parent, string name, Vector3 position, Vector3 scale, Color color, float metallic = 0f, float smoothness = .28f)
    {
        var go = GameObject.CreatePrimitive(PrimitiveType.Cube);
        go.name = name;
        go.transform.SetParent(parent, false);
        go.transform.localPosition = position;
        go.transform.localScale = scale;
        var renderer = go.GetComponent<Renderer>();
        renderer.sharedMaterial = MFMaterialPalette.Get(color, metallic, smoothness);
        var collider = go.GetComponent<Collider>();
        if (collider != null) Object.Destroy(collider);
        return go;
    }

    public static GameObject Sphere(Transform parent, string name, Vector3 position, Vector3 scale, Color color)
    {
        var go = GameObject.CreatePrimitive(PrimitiveType.Sphere);
        go.name = name;
        go.transform.SetParent(parent, false);
        go.transform.localPosition = position;
        go.transform.localScale = scale;
        go.GetComponent<Renderer>().sharedMaterial = MFMaterialPalette.Get(color);
        var collider = go.GetComponent<Collider>();
        if (collider != null) Object.Destroy(collider);
        return go;
    }

    public static GameObject Cylinder(Transform parent, string name, Vector3 position, Vector3 scale, Color color, float metallic = .12f, float smoothness = .34f)
    {
        var go = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
        go.name = name;
        go.transform.SetParent(parent, false);
        go.transform.localPosition = position;
        go.transform.localScale = scale;
        go.GetComponent<Renderer>().sharedMaterial = MFMaterialPalette.Get(color, metallic, smoothness);
        var collider = go.GetComponent<Collider>();
        if (collider != null) Object.Destroy(collider);
        return go;
    }
}
