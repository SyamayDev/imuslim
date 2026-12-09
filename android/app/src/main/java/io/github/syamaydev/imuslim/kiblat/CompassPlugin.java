package io.github.syamaydev.imuslim.kiblat;

import android.Manifest;
import android.content.Context;
import android.content.pm.PackageManager;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.SystemClock;
import android.view.Surface;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Kompas native untuk arah kiblat.
 *
 * Membaca sensor rotation vector (fusi magnetometer + akselerometer + giroskop) lalu mengirim
 * event "heading" ke halaman Kiblat: arah atas layar terhadap utara MAGNETIK, kemiringan ponsel,
 * dan status kalibrasi magnetometer dari sistem. Koreksi deklinasi (utara magnetik → utara sejati)
 * dihitung di halaman dengan WMM2025, sama dengan versi web.
 *
 * start() · stop() · event "heading" {heading, accuracy, status, pitch, roll}
 * locationGranted() → {granted}: izin lokasi sudah diberikan? (tanpa memunculkan dialog izin)
 */
@CapacitorPlugin(name = "Compass")
public class CompassPlugin extends Plugin implements SensorEventListener {

    private static final long MIN_INTERVAL_MS = 50; // ±20 pembaruan per detik

    private SensorManager sensors;
    private Sensor rotation;
    private Sensor magnetic;
    private boolean active;
    private long lastEmit;
    /** Status kalibrasi magnetometer: 0 tidak dapat diandalkan · 1 rendah · 2 sedang · 3 tinggi · -1 belum diketahui. */
    private int magneticStatus = -1;
    private final float[] matrix = new float[9];
    private final float[] remapped = new float[9];
    private final float[] orientation = new float[3];

    @Override
    public void load() {
        sensors = (SensorManager) getContext().getSystemService(Context.SENSOR_SERVICE);
        if (sensors == null) return;
        rotation = sensors.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);
        // Tanpa giroskop: rotation vector geomagnetik (lebih bergetar, tetap mengacu utara magnetik).
        if (rotation == null) rotation = sensors.getDefaultSensor(Sensor.TYPE_GEOMAGNETIC_ROTATION_VECTOR);
        magnetic = sensors.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD);
    }

    @PluginMethod
    public void start(PluginCall call) {
        if (sensors == null || rotation == null) {
            call.reject("Perangkat ini tidak memiliki sensor kompas.", "UNAVAILABLE");
            return;
        }
        register();
        call.resolve(new JSObject().put("sensor", rotation.getType() == Sensor.TYPE_ROTATION_VECTOR ? "rotation_vector" : "geomagnetic_rotation_vector"));
    }

    /** Untuk memperbarui lokasi masjid terdekat secara diam-diam hanya bila izin sudah ada. */
    @PluginMethod
    public void locationGranted(PluginCall call) {
        boolean fine = getContext().checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED;
        boolean coarse = getContext().checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
        call.resolve(new JSObject().put("granted", fine || coarse));
    }

    @PluginMethod
    public void stop(PluginCall call) {
        unregister();
        active = false;
        call.resolve();
    }

    private void register() {
        if (active) return;
        active = true;
        magneticStatus = -1;
        sensors.registerListener(this, rotation, SensorManager.SENSOR_DELAY_GAME);
        // Hanya untuk status kalibrasi (onAccuracyChanged); nilainya tidak dipakai.
        if (magnetic != null) sensors.registerListener(this, magnetic, SensorManager.SENSOR_DELAY_UI);
    }

    private void unregister() {
        if (sensors != null) sensors.unregisterListener(this);
    }

    @Override
    protected void handleOnPause() {
        if (active) unregister();
    }

    @Override
    protected void handleOnResume() {
        if (active) {
            active = false;
            register();
        }
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) {
        if (sensor.getType() == Sensor.TYPE_MAGNETIC_FIELD) magneticStatus = accuracy;
    }

    @Override
    public void onSensorChanged(SensorEvent event) {
        if (event.sensor != rotation) {
            if (event.sensor.getType() == Sensor.TYPE_MAGNETIC_FIELD && magneticStatus < 0) magneticStatus = event.accuracy;
            return;
        }
        long now = SystemClock.elapsedRealtime();
        if (now - lastEmit < MIN_INTERVAL_MS) return;
        lastEmit = now;

        SensorManager.getRotationMatrixFromVector(matrix, event.values);
        // Petakan sumbu ke rotasi layar agar arah yang dihitung = arah bagian atas layar.
        int axisX;
        int axisY;
        switch (displayRotation()) {
            case Surface.ROTATION_90:
                axisX = SensorManager.AXIS_Y;
                axisY = SensorManager.AXIS_MINUS_X;
                break;
            case Surface.ROTATION_180:
                axisX = SensorManager.AXIS_MINUS_X;
                axisY = SensorManager.AXIS_MINUS_Y;
                break;
            case Surface.ROTATION_270:
                axisX = SensorManager.AXIS_MINUS_Y;
                axisY = SensorManager.AXIS_X;
                break;
            default:
                axisX = SensorManager.AXIS_X;
                axisY = SensorManager.AXIS_Y;
        }
        SensorManager.remapCoordinateSystem(matrix, axisX, axisY, remapped);
        SensorManager.getOrientation(remapped, orientation);

        double heading = (Math.toDegrees(orientation[0]) + 360.0) % 360.0;
        // Rotation vector (API 18+): values[4] = perkiraan akurasi arah (radian), −1 bila tidak ada.
        double accuracy = event.values.length > 4 && event.values[4] >= 0 ? Math.toDegrees(event.values[4]) : -1;
        JSObject data = new JSObject()
            .put("heading", heading)
            .put("accuracy", accuracy)
            .put("status", magneticStatus >= 0 ? magneticStatus : event.accuracy)
            .put("pitch", Math.toDegrees(orientation[1]))
            .put("roll", Math.toDegrees(orientation[2]));
        notifyListeners("heading", data);
    }

    @SuppressWarnings("deprecation")
    private int displayRotation() {
        try {
            return getActivity().getWindowManager().getDefaultDisplay().getRotation();
        } catch (RuntimeException e) {
            return Surface.ROTATION_0;
        }
    }
}
