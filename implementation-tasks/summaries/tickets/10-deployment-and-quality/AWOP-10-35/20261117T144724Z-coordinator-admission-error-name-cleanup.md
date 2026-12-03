# Claim Reservationのエラー名整理

- Worker: coordinator、slot-1（読み取りレビュー）
- Outcome: local cleanup applied; targeted tests passed; final acceptance pending
- Execution Repository: control-plane
- Updated At: 2026-11-17T14:47:24Z

## 変更

- admissionエラーの名前を、元のプロパティ挿入位置で最終名に一度だけ設定するよう整理した。両方の発行元識別、エラーの情報、読み取り順は維持した。
- 未使用パーサーの候補は今回の差分に含めていない。

## 検証

- 反映した単一変更の候補で、既存の関連単体テスト27件が成功し、fail／skip／cancel／todoは0。共通TAPガードと対象Lintも成功した。
- 変更前後の6条件比較で、通常の組み込み機能を使う場合のgetter順、Errorのプロパティ順・属性、最終name・stack先頭、2種類の発行元識別が一致した。独立した読み取りレビューも通常経路での不具合を報告しなかった。組み込みメソッドを差し替えた場合の中間状態までは同一と主張しない。
- 反映後のControl Planeのソース・DB定義・テスト・スクリプト・CI設定は、検証候補と一致し、結合SHA-256は `938064a4c889fa904c46fbecebcbca4b23480b388a50fce5f97d31db9b2195b2`。変更したファイルは `8aa0a8c33f2ae53d5ab323ad3975d7da89f989154e0f46ea245fd789574ee29f`。差分の空白検査も成功した。

## 留保

- 直前の全体・DB検証はこの変更前のソースに対する結果である。現行ソースの関連実DB検証と正式受入は別途必要。Commit・Pushは行っていない。
