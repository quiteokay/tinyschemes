#!/bin/sh
# Turn the staging page into the live page (step 2 of a promotion). Run from christmasiest/.
sed 's/trip-preview\.json/trip.json/g; s/PREVIEW · //; s/· Staging v/· v/; s/manifest-preview\.webmanifest/manifest.webmanifest/; s/web-app-title" content="Staging"/web-app-title" content="Christmasiest"/' preview.html > index.html
