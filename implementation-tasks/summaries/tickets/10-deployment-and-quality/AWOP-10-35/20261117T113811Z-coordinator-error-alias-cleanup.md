# 内部エラー別名の整理

- Worker: coordinator、slot-1〜3（読み取りレビュー）
- Outcome: local change and targeted validation completed; formal acceptance pending
- Execution Repository: control-plane
- Updated At: 2026-11-17T11:38:11Z

## 対応

- 利用者の不要な別名・中継を削除する指示に沿い、Control Plane内部の同値な別名14個を除いた。Map承認4個、Command Outbox 1個、Remote Cancel Target 8個、構造化ログ 1個が対象。呼出元と既存テストは元の正規定数へ変更し、識別する文字列とログのschema versionは変えていない。
- Outboxの別名は診断コード一覧で実際に使われていたため、一覧から削除せず同じ値の正規定数に置き換えた。Remote Cancelのrepository固有のunavailable／invariantは保持した。Protocolの公開exportは対象に含めていない。
- エラーの発行元識別についても、永続化・実行・workflowの代表的な呼出先と既存テストを確認した。確認した識別は認可、保存失敗、ロールバックなどの分類に使われており、動作を維持して削除できる候補は特定できなかった。実行領域のレビューは一部未確認を報告した。

## 検証

- 現行ソースの隔離候補で、関連する既存単体5ファイル85件が成功し、fail／skip／cancel／todoは0。共通TAPガードも成功した。
- 変更したRemote Cancel Targetの既存統合1件は、専用の移行済みPostgreSQL 16で成功し、必須skipは0。外部通信とGit実行を制限し、検証用DBを終了した。
- Control Planeのテストコンパイルとrepository-remaining型検査、変更13ファイルのLint、`git diff --check`が成功。型検査とテストに使った候補パッチはSHA-256 `5a6b0fd0c9a015af27fc9a4dcf1ed987bad923e363e385656880d144d73ba8c1`。
- 独立レビューは候補と元の定義・利用先を比較し、具体的な回帰を報告しなかった。レビュー自身はテストを実行していない。反映後に製品src全体と変更したテスト3ファイルが候補と一致したことを照合した。

## 留保

- 以前に成功したControl Plane全体テストは、この別名整理より前の入力に対する結果である。今回の変更後は上記の関連検証を実施した。
- 共通CLIでのレビュー報告と既存の各Taskの正式受入は別途保留。Hosted CI、Commit、Pushは行っていない。
