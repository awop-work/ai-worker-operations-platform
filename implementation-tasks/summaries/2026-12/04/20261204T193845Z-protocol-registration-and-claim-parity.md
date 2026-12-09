# 登録と初期解析受領の応答契約

- Worker: Coordinator
- Attempt: 手動照合・検証
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-12-04T19:38:45Z

## 実行結果

旧Protocol `11c5bc6` と、現在のControl PlaneとRunnerが固定するRust Protocol `37b6880` で、登録6条件、初期解析受領7条件を比較した。通常の登録、復元世代の等価な数値表記、初期解析の受領・対象なしは両方が受理した。異なる登録先、期限の順序、許可されない追加フィールド、古いSessionと異なるRepository Scopeは双方が拒否した。

## 変更Path

- 製品コードの変更なし。

## 検証

- 旧版アーカイブの `runner-protocol-contract.ts` と `initial-analysis-transport.ts` を `11c5bc6` と照合した。Nodeの固定版のパーサーと、Cargoをオフラインで使った固定Rust側で同じ合成レスポンス13件の期待結果を確認した。旧版の既存初期解析受領試験1件も成功した。
- Runner `1699715` の現行作業ツリーで `cargo test --locked --offline -j 2 -p awop-runner --lib -- transport::initial_analysis:: identity::registration::` は3件成功。キーの順序を含む正確な初期解析コマンド、古いSession・不一致Scopeの拒否、登録状態の再認証を確認した。
- 固定版 `26d9455` の `initial-analysis-runner-transport.ts` と現行Control Plane `3dc0c73` の `runner_initial_analysis_claim.rs` では、通常の初期解析受領応答に両方ともScope記録と計算済みダイジェストを入れる。現行Control Planeの共有DB試験では、該当応答の構造、ダイジェスト、同一再送、SessionとScopeの拒否が通っている。[既存の認証済みHTTP検証](../../tickets/04-workflow/AWOP-04-13-C1/20261204T170339Z-coordinator-c5-durable-replay.md)

## Findings

- 登録先に返すOwner IDの不対UTF-16は旧HTTPのパーサーを通るが、現行RustのJSONデコーダーは拒否する。通常の登録はPostgreSQLで保存したIDを応答する。新規のユーザーIDはOAuth登録時にUUIDとして生成される。
- Scope記録・ダイジェストの欠落と、ダイジェストの不一致を旧RunnerはHTTP受信段階で通す。旧Runnerの初期解析実行入口も実行前にダイジェストを計算して比較する。RustはHTTP受信時に拒否するため、認可やダイジェスト検査を緩和しない。
- 13条件は確認した応答に限る。他の公開入力の不対UTF-16、公開ヘルパー、配布版の確認は残る。[Protocolの既存調査](./20261204T171036Z-review-protocol-p1-p3-compatibility-batch-slot-2-attempt-02.md)

## Follow-up

- 旧比較で残る入力を、通常の作成元・読取元の両方に結び付けて確認する。
