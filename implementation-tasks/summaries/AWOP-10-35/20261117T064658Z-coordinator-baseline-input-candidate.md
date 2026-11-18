# Baseline Draft入力とエラー中継の修正案

- Worker: coordinator、slot-1（読み取りレビュー）
- Outcome: candidate validated; application and acceptance pending
- Execution Repository: control-plane、protocol
- Updated At: 2026-11-17T06:46:58Z

## 確認結果

- 現行のBaseline DraftとAnalysis Bindingの入力処理に、引数を変更せず既存エラー発行処理へ渡すだけの中継が2箇所残っていた。修正案ではそれらを除き、既存のエラー分類・message・cause・同一性を維持する。
- 同じBaseline Draft入力処理では、監査対象を照合する10条件が同じ拒否処理を個別に呼んでいた。修正案では必要な属性と値を順に照合する。Project、actor、Map subject、event、outcomeと3つの任意IDの条件は維持する。
- 既存のAnalysis Binding単体テスト2ファイルに旧 `error.code` の参照が残り、修正前の現行コードでそれぞれ5件と1件が失敗した。修正案は既存のコード分類関数を使い、テストケースと期待するエラーコードを変更しない。
- 修正案を含む隔離コピーで、既存の5単体テストファイル32件と、専用の移行済みPostgreSQL 16を使ったBaseline Draft永続化テスト30件が成功し、fail／skip 0。両方で共有TAP guardが成功した。所有ラベルを確認して検証用DBを終了した。
- 公開入力処理による監査属性の1,024通りを変更前後で比較し、正常1件と拒否1,023件の結果・エラー分類・message・causeが一致した。既存設定のstrict emit、対象4ファイルのLint、検証用TypeScriptの型検査も成功した。
- 独立した読み取りレビューは、10属性とその照合順、既存エラー発行処理、テストの期待コードを比較し、具体的な回帰を報告しなかった。レビュー担当者はテストやDBを実行していない。

## 入力と留保

- 比較した現行Control Plane入力の結合SHA-256は `2f6e220a03e3ae0b0ce6e9e331d470e53f29ba107f4a4bf7f48c85f80245a878`、Protocolは `7a5c4015e383fd0f8a7314b696945045c755499c1c05d3add04746330c2d58ce`。差分案のSHA-256は `d65b779260fb5ed2af176e80585142b57e233deb5a23e80a273feef4600f09e3`。
- 修正案はまだ製品Repositoryへ反映していない。検証結果は候補入力のものであり、実ファイルへの適用と正式受入を意味しない。
