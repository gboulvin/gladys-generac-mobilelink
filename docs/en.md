# Generac MobileLink

Generac and Honeywell generators: status, alerts, runtime

## Installation

In Gladys, open **Integrations**, then the external integrations store, search for **Generac MobileLink** and click **Install**.

## Configuration

MobileLink has no public API (and no local one: this integration uses the **cloud** only). Like the Home Assistant integration it reproduces ([ha-generac](https://github.com/binarydev/ha-generac)), it reads the same data as the MobileLink web app:

1. Sign in to [app.mobilelinkgen.com](https://app.mobilelinkgen.com) in your browser.
2. In the developer tools (Network tab), copy the `Cookie` header of a request to that site.
3. Paste it in **Session cookie**, set the **Refresh interval** (60 s minimum), save, then press **Test the connection**.

The cookie expires from time to time: paste a fresh one when the status says the session expired. It is stored as a secret and never logged.

## Devices

Each generator of your account is offered in the Discovery tab, with: status (text), running, connected to the cloud, alert level (0 none, 1 maintenance, 2 warning), run hours and battery voltage (when MobileLink reports them).

## Scenes and dashboards

**Triggers**: generator status changed, generator alert (warning or maintenance), generator connection changed (online or offline). Each fires once per change, with filters on the generator.

**Action**: refresh the generators (outputs: generators found, running, with an alert).

**Widget**: _Generators_ shows the status of each generator, with a refresh button.

## Limits

The MobileLink endpoints are not documented by Generac and may change. Generator control (start/stop) is not offered.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-generac-mobilelink/issues).
