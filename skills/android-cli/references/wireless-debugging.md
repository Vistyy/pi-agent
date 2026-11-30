# Reconnect a paired phone

Pairing trusts devbox's Android Debug Bridge (ADB) key. A live connection also needs **Wireless debugging** on and a reachable network address. Turning wireless debugging off ends the connection; it normally does not forget the key. Use the same devbox user and managed Android shell as before. A pairing is not permission to inspect or control the phone for an unrelated task.

## Use the existing pairing first

1. For a requested phone task, run `adb devices -l`. If the intended phone is listed as `device`, skip to the identity check in step 4. ADB may already have reconnected automatically.
2. If the phone is still missing, run `adb mdns services`. Use the intended phone's `_adb-tls-connect._tcp` endpoint, not `_adb-tls-pairing._tcp`. If discovery is empty or ambiguous, ask the user to enable **Settings → Developer options → Wireless debugging** on the trusted home Wi-Fi and give you **IP address & port** from that page. Don't ask the user to open the pairing dialog. Use the current port, not one from a previous session.
3. Run `adb connect HOST:PORT` for that endpoint. If the phone displays a Tailscale address and the connection times out, keep the port and use the phone's current home Wi-Fi IP instead. This worked for the Galaxy S21 FE when the tailnet ping succeeded but ADB timed out. Use the LAN address reported for that same peer by a direct `tailscale ping`, or ask the user for the IP in their phone's Wi-Fi network details. A relay address is not the phone's address. A timeout alone is not a reason to pair again.
4. Match the endpoint to the user's phone, then take `SERIAL` from `adb devices -l`. Require `adb -s "$SERIAL" get-state` to print `device`. Check `adb -s "$SERIAL" shell getprop ro.product.model` before input or installation. The user's Galaxy S21 FE previously reported `SM-G990B2`; a model name alone cannot distinguish two identical phones. If identity or authorization is unclear, stop. For the requested app task, use `--device "$SERIAL"` with `android` and `-s "$SERIAL"` with `adb`. Keep automated app journeys on the dedicated test emulator unless the user explicitly authorizes phone testing.

## Pair only if trust is missing

If the phone forgot devbox, its authorization expired, or the ADB key changed, explain that pairing grants devbox debugging access to the whole phone and get confirmation. On Android 11 or newer, the user can open **Pair device with pairing code**. Run `adb pair HOST:PAIRING_PORT` and have the user enter the temporary code at the prompt when possible. Do not save the code, key, or either port in documentation. Then connect with the **connection** port from the main page and verify the target as above.

After the task, the user can switch wireless debugging off without uninstalling anything. To revoke trust, choose devbox under **Paired devices** and tap **Forget**.
