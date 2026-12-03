# AWOP-10-35 実行Summary

- Worker: coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: spec、control-plane、protocol
- Updated At: 2026-11-16T18:21:17Z

## 実行結果

元計画の未受入タスクのうち、C20、C11、C15について、現在のSourceと受入待ちの根拠を照合した。製品Sourceは変更していない。評価用の個別根拠は共通基盤の内部領域に保存した。

## 変更Path

- 製品Repositoryの変更なし。

## 検証

- C20: 現在のfixture SHA `97cf4b469419f8838c40da80ef97073beee6790021b1bcb4ef87c0a2aaabea33` は元の完了Reportと一致。許可された追加行のみを逆に除くと、記録された変更前のfixtureと完全に一致し、元の4ケースの本文も保持されている。
- C20: 現行のstrict設定を継承しBrowser operationsの5ファイルをemit、既存のalias rewriteを実行。現行Protocolと専用ローカルDBの隔離Schemaを使用した実行は16 pass／0 fail・skip・cancel・todoで、既存のTAP guardも成功。対象file Lintとdiff checkも成功した。初回のcompiled実行は一時Directoryの別名Pathによりalias rewriteが起動せず失敗したため、Pathを正して再実行した。
- C11: 新規に所有したPostgreSQL 16と現行migrationで、compiled Cancel C0／C2の7件が成功し、既存TAP guardも成功。strict emit、alias rewrite、対象file Lint、diff check成功。現行Sourceには旧契約の6件に対する追加ケースが1件ある。所有ラベルを確認して検証Containerを停止・削除し、既存DBは使用していない。
- C15: 同様の新規所有PostgreSQL 16で、現行のWAITING 3件とR4 15件が成功し、既存TAP guardも成功。対象2ファイルのstrict emit、alias rewrite、Lint成功。検証Containerの後片付けを確認した。
- 両DB検証は現行Control Plane・ProtocolのSourceと対象Testのfingerprintを実行前後で比較した。過去のReportの完了として新たな実行を読み替えていない。

## Findings

- 停止済みの元セッションに、元計画の未受入の子タスクが13件ある。これには完了Reportの再評価待ちに加え、C11のpartial ReportとC15の未実行の引継ぎTaskが含まれる。単独のレビューReportは対象Taskの受入状態とは分ける。
- C0の旧revisionはCritical準備に `remaining:compiled` と旧19ファイルを指定するが、現行CIは後続の承認済み最適化でDemo専用のコンパイルと22ファイルを使用する。旧条件を現行Sourceの事実としてそのまま受け入れず、現行の要求と検証に合わせてTaskの扱いを確認する必要がある。
- 共通CLIの現行セッションは実行中で、Task／Attempt／評価履歴は空。元セッションは停止済みで、Taskと履歴が保存されている。現行セッションの評価方式では、指定されている旧受入評価を実行できない。

## Follow-up

- 元セッションを再開できたら、Task revisionとReport attemptに対応する新しい根拠で該当評価のみを再確認する。C11はpartial Reportのまま受け入れず、C15は引継ぎReportを取得する。セッションの停止・再起動には利用者の許可が必要。
