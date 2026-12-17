# Generac MobileLink

Generac- und Honeywell-Generatoren: Status, Warnungen, Laufzeit

## Installation

Öffnen Sie in Gladys **Integrationen**, dann den Store für externe Integrationen, suchen Sie **Generac MobileLink** und klicken Sie auf **Installieren**.

## Konfiguration

MobileLink hat keine öffentliche API (und keine lokale: diese Integration nutzt nur die **Cloud**). Wie die nachgebildete Home-Assistant-Integration ([ha-generac](https://github.com/binarydev/ha-generac)) liest sie dieselben Daten wie die MobileLink-Web-App:

1. Melden Sie sich im Browser bei [app.mobilelinkgen.com](https://app.mobilelinkgen.com) an.
2. Kopieren Sie in den Entwicklertools (Reiter Netzwerk) den `Cookie`-Header einer Anfrage an diese Seite.
3. Fügen Sie ihn bei **Session-Cookie** ein, stellen Sie das **Aktualisierungsintervall** ein (mindestens 60 s), speichern Sie und klicken Sie auf **Verbindung testen**.

Das Cookie läuft gelegentlich ab: fügen Sie ein neues ein, wenn der Status eine abgelaufene Sitzung meldet. Es wird als Geheimnis gespeichert und nie protokolliert.

## Geräte

Jeder Generator Ihres Kontos wird im Reiter Erkennung angeboten, mit: Status (Text), läuft, mit der Cloud verbunden, Alarmstufe (0 keine, 1 Wartung, 2 Warnung), Betriebsstunden und Batteriespannung (sofern MobileLink sie meldet).

## Szenen und Dashboards

**Auslöser**: Generatorstatus geändert, Generatoralarm (Warnung oder Wartung), Generatorverbindung geändert (online oder offline). Jeder löst einmal pro Änderung aus, mit Filtern auf den Generator.

**Aktion**: Generatoren aktualisieren (Ausgaben: gefundene, laufende, mit Warnung).

**Widget**: _Generatoren_ zeigt den Status jedes Generators mit einer Schaltfläche zum Aktualisieren.

## Grenzen

Die MobileLink-Endpunkte sind von Generac nicht dokumentiert und können sich ändern. Eine Steuerung (Start/Stopp) wird nicht angeboten.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-generac-mobilelink/issues).
