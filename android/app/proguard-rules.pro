# Rules of R8 for the release build (docs/11a-device-build.md, section 3.3). A library brings its own
# rules in its AAR; a rule goes here only for something a build or a check on a device showed broken,
# as narrow as it can be and with the reason next to it.

# Line numbers for the crash reports: Crashlytics restores the names from mapping.txt, and the
# source file name itself is not needed in the app.
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile
