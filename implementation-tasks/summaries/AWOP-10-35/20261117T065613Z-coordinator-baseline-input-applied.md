# Baseline入力の整理とテスト修正

- Worker: coordinator、slot-1（候補の読み取りレビュー）
- Outcome: applied and locally validated; formal acceptance pending
- Execution Repository: control-plane、protocol
- Updated At: 2026-11-17T06:56:13Z

## 変更

- Baseline DraftとAnalysis Bindingの入力処理から、エラーコードとfieldをそのまま既存発行処理へ渡すだけの中継を2つ削除した。監査入力の10条件は、必要な属性と値を順に照合する形へ整理した。
- Analysis Bindingの既存単体テスト2ファイルで、旧 `error.code` を読む箇所を現在の分類関数に合わせた。各テストケースと期待コードは維持した。変更前の現行コードでは両ファイルで計6件が失敗していた。

## 検証

- 現行のControl Plane入力と、テスト済み候補のsrc、prisma、tests、scripts、.githubの結合SHA-256は `1a4445035f767db19b0a831f81900516ff687d39a78a495ffa8fb1c2781375e2`、Protocolは `7a5c4015e383fd0f8a7314b696945045c755499c1c05d3add04746330c2d58ce` でそれぞれ一致した。packageとTypeScript設定も一致した。
- 既存のBaseline／Analysis Binding単体テストは、候補で実行した5ファイル32件と、その後の関連2ファイル30件がそれぞれ成功し、fail／skip 0。strict emit、対象Lint、差分チェックも成功した。
- 候補を使った既存永続化テスト30件は、専用の移行済みPostgreSQL 16とテスト内のトランザクション模擬を使用し成功、fail／skip 0。4件のPostgreSQL専用ケースを含む。検証用DBは所有ラベルを確認して終了した。
- 公開入力処理の監査属性1,024通りとエラー8経路を変更前後で比較し、受理・拒否、分類コード、message、cause等が一致した。独立レビューでは具体的な回帰は見つからなかった。

## 留保

- 対象Taskの正式受入は未完了。候補に対する実行結果は、実ファイルとの入力一致を確認したうえで帰属している。全CriticalやHosted CIの成功は、この記録から推定しない。
