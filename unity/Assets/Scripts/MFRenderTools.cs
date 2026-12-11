using UnityEngine;

/// <summary>
/// Runtime framing and screenshot helpers for first Unity visual validation.
/// F1: city overview, F2: residential district, F3: industrial landmark,
/// F12: save a PNG screenshot under Application.persistentDataPath.
/// </summary>
public sealed class MFRenderTools : MonoBehaviour
{
    [SerializeField] private Camera targetCamera;
    private Vector3 focus = new Vector3(130f,0f,160f);
    private float size = 210f;

    public void Configure(Camera camera)
    {
        targetCamera = camera;
        FocusCity();
    }

    private void Update()
    {
        if (targetCamera == null) return;
        if (Input.GetKeyDown(KeyCode.F1)) FocusCity();
        if (Input.GetKeyDown(KeyCode.F2)) FocusResidential();
        if (Input.GetKeyDown(KeyCode.F3)) FocusIndustrial();
        if (Input.GetKeyDown(KeyCode.F12)) Capture();
    }

    private void FocusCity() => SetFocus(new Vector3(130f,0f,160f),210f);
    private void FocusResidential() => SetFocus(new Vector3(25f,5f,181f),48f);
    private void FocusIndustrial() => SetFocus(new Vector3(130f,5f,280f),34f);

    private void SetFocus(Vector3 point,float orthographicSize)
    {
        focus=point;
        size=orthographicSize;
        targetCamera.orthographic=true;
        targetCamera.orthographicSize=size;
        Vector3 offset=new Vector3(.82f,.92f,1f).normalized*size*1.22f;
        targetCamera.transform.position=focus+offset;
        targetCamera.transform.LookAt(focus,Vector3.up);
    }

    private void Capture()
    {
        string stamp=System.DateTime.Now.ToString("yyyyMMdd_HHmmss");
        string path=System.IO.Path.Combine(Application.persistentDataPath,"MF_Render_"+stamp+".png");
        ScreenCapture.CaptureScreenshot(path,2);
        Debug.Log("MF render screenshot requested: "+path);
    }
}