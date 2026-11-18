# CI用DB起動テストの現行結果照合

- Worker: coordinator
- Outcome: 個別結果の照合成功。正式受入は別途判定。
- Execution Repository: control-plane、protocol
- Updated At: 2026-11-18T03:08:51Z

## 照合結果

- 現行入力の通常テストTAPを確認し、偽Dockerを使う正常起動と容量不足の2ケースが、それぞれ成功しskipされていないことを確認した。TAPのSHA-256 `ba25a510aa6174a2cb063fc30bda15d5d02e9f5f37851f14b4f937e1b17010ab` は実行記録に一致する。
- この実行のControl Plane入力 `3bf9517906236b94e1b5ead4596e9b334aa02bbd61ef6932fcd8544d6c1371b5` は、対象Actionとテストを含む実行コピーと現行ソースが一致する。テストcompilerの既存globは対象ファイルを含み、既存collectorは生成されたテストを収集する。
- これは既存TAPの個別確認であり、テストの再実行ではない。通常テスト全体には別のskipと除外があり、実Docker容量不足やHosted CIの成功は示さない。
