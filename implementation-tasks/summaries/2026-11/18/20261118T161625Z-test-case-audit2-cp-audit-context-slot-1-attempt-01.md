# test-case-audit2-cp-audit-context 実行Summary

- Task: test-case-audit2-cp-audit-context
- Worker: slot-1
- Attempt: 2173c64c-145c-4fb6-b044-7c2c1851b1a3
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-18T16:16:25.272Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の指定16宣言を判定した。判定は静的照合に基づき、テストや実DBは実行していない。旧模擬永続化テストは削除の代替根拠に使っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 指定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f と一致。
- CASE|tests/unit/audit-context.test.ts|65|残す|有効な監査コンテキストの Actor・Project・Generation・日時が変換時に失われると、監査主体や復元世代の追跡が壊れる。近い append 契約テストは全項目を同じ粒度では確認しない|src/control-server/persistence/audit-context.ts:231、src/control-server/audit/audit-event-contract.ts:583、tests/unit/audit-event-contract.test.ts:66、spec:requirements/09-interface-and-artifacts.md:234: 静的照合
- CASE|tests/unit/audit-context.test.ts|83|残す|Prisma の bigint 世代を安全な数値に変換できない、または範囲外を受け入れると、復元世代の誤認や精度損失が起きる。event と record の正常変換と event の範囲外を確認する|src/control-server/persistence/audit-context.ts:193、src/control-server/persistence/audit-event-store.ts:275: 静的照合。record 側には現在の製品呼出元を確認できなかったが、event 側の検証には必要。
- CASE|tests/unit/audit-context.test.ts|113|削除可|record の日時保持と同時刻許容を検証するが、固定コミットの src に record validator の呼出元はなく、このテストを消しても現行製品経路の日時検証は失われない。将来 record を製品接続する際には、その経路の日時契約を別途検証する必要がある|src/control-server/persistence/audit-context.ts:269、src/control-server/audit/audit-event-contract.ts:583: 静的照合。record の時刻順序が製品要件である根拠は確認できなかった。
- CASE|tests/unit/audit-context.test.ts|126|残す|Actor・Project・Generation・作成時刻の欠落時に fail closed できなければ、不完全な監査記録や誤ったスコープが生じる。append 契約は必要項目を先に検査する一方、他の製品呼出元も event validator を直接使用する|src/control-server/persistence/audit-context.ts:231、src/control-server/persistence/project-repository.ts:375、src/control-server/persistence/membership-repository.ts:396、src/control-server/audit/audit-event-contract.ts:586: 静的照合。record の updatedAt 欠落は現行製品呼出元がないため、それ単独では保持理由にしていない。
- CASE|tests/unit/audit-context.test.ts|154|残す|digest と metadata を省略する直接呼出し、および token という文字列を含む正当な actor ID を受理できなければ監査操作を誤って拒否する。append 契約では digest 必須なので、そのテストだけでは直接呼出しの任意性を代替できない|src/control-server/persistence/audit-context.ts:168、src/control-server/persistence/audit-context.ts:244、src/control-server/persistence/project-repository.ts:375、src/control-server/audit/audit-event-contract.ts:586: 静的照合
- CASE|tests/unit/audit-context.test.ts|170|残す|型不正の Actor・Generation・digest・日時や未発行 Project を受け入れると監査の帰属や時刻が壊れる。近い契約テストは Project 偽装を確認するが、この型不正の組合せを代替しない|src/control-server/persistence/audit-context.ts:161、src/control-server/persistence/audit-context.ts:180、tests/unit/audit-event-contract.test.ts:91: 静的照合
- CASE|tests/unit/audit-context.test.ts|193|削除可|event への更新時刻と record への occurredAt の混入、古い更新時刻を直接 validator に渡すケース。製品の append 契約は既知フィールドだけで context を組み立て、record validator には現行製品呼出元がないため、この宣言固有の record 時刻順序は現行経路で観測されない。実際の createdAt 検証は 170 行のケースと append 契約テストに残る|src/control-server/audit/audit-event-contract.ts:600、src/control-server/persistence/audit-context.ts:261、tests/unit/audit-context.test.ts:170、tests/unit/audit-event-contract.test.ts:66: 静的照合。将来 record を製品接続する場合は順序制約をその製品経路で再検証する。
- CASE|tests/unit/audit-context.test.ts|220|統合後削除可|raw body・raw log・入れ子が監査 metadata に残ると秘密情報が保存される。実 append 契約テストは payload と入れ子を拒否するが、対象の raw キーそのものは確認していない。tests/unit/audit-event-contract.test.ts:115 の不正 metadata 群に { raw: 'stdout: raw output' } を加え、同じ拒否を確認した後に削除できる|src/control-server/audit/audit-event-contract.ts:612、src/control-server/audit/audit-event-contract.ts:651、tests/unit/audit-event-contract.test.ts:115、spec:requirements/09-interface-and-artifacts.md:216: 静的照合。提案した統合は未実施。
- CASE|tests/unit/audit-context.test.ts|237|統合後削除可|秘密キーとローカルパスが metadata に入ると監査記録へ漏れる。実 append 契約テストは秘密キーのマスクを確認するがパス値を確認しない。同テストに detail のローカルパスとマスク後の値・元値非混入を追加後に削除できる|src/control-server/persistence/audit-context.ts:207、src/control-server/audit/audit-event-contract.ts:612、tests/unit/audit-event-contract.test.ts:159、spec:requirements/09-interface-and-artifacts.md:216: 静的照合。提案した統合は未実施。
- CASE|tests/unit/audit-context.test.ts|257|残す|未知フィールド名自体に秘密値が入り、値にローカルパスが入った異常入力では、検証失敗を返す際の反射が漏洩経路になる。単なる raw metadata の拒否や秘密キーのマスクでは、エラーへのフィールド名・値の混入を代替できない|src/control-server/persistence/audit-context.ts:131、src/control-server/persistence/audit-context.ts:51、tests/unit/audit-event-contract.test.ts:115、spec:requirements/13-decisions.md:139: 静的照合
- CASE|tests/unit/audit-context.test.ts|271|削除可|汎用 validator の kind 省略・不一致の直接呼出しを検証するが、現行製品では event wrapper が expectedKind を指定し、汎用 validator を直接呼び出さない。record wrapper にも製品呼出元がないため、この宣言の直接 API 操作は現行製品経路に到達しない|src/control-server/persistence/audit-context.ts:281、src/control-server/persistence/audit-context.ts:293、src/control-server/audit/audit-event-contract.ts:612: 静的照合
- CASE|tests/unit/audit-event-store.test.ts|132|削除可|Project ごとの連番割当と外側 transaction の利用が壊れると、監査順序やドメイン変更との原子性が壊れる。実 DB テストが初回連番、同一 Project の並行連番、外側 rollback を確認する。結果の freeze は実 append 契約テストでも確認され、模擬 lock 呼出回数自体は製品上の代替条件ではない|tests/integration/awop-09-10-audit-event-store.test.ts:175、tests/integration/awop-09-10-audit-event-store.test.ts:198、tests/integration/awop-09-10-audit-event-store.test.ts:224、tests/unit/audit-event-contract.test.ts:86: 静的照合。実 DB テストは環境条件により skip されるため、削除後の必須ゲートでは専用 DB を用意して実行する必要がある。
- CASE|tests/unit/audit-event-store.test.ts|156|残す|Invite の narrow port が誤った subject や OTHER を受け入れると、Invite 操作の分類が失われる。契約テストは validator を直接検証するが、実際に composition される port の委譲と拒否時の無書込みは代替しない|src/auth/invite-production-composition.ts:29、tests/unit/audit-event-contract.test.ts:204、tests/unit/audit-event-store.test.ts:156、spec:requirements/09-interface-and-artifacts.md:241: 静的照合
- CASE|tests/unit/audit-event-store.test.ts|184|残す|Artifact 本体削除後の安全な metadata が store の返却値または create data から欠落すると、削除後の監査情報が失われる。契約テストは変換結果、実 DB の近接テストは lifecycle event 名を確認するが、対象 metadata 全体の store 書込みを同じ形では確認しない|src/control-server/persistence/audit-event-store.ts:265、tests/unit/audit-event-contract.test.ts:241、tests/integration/awop-09-08-artifact-storage.test.ts:1521、spec:requirements/09-interface-and-artifacts.md:214: 静的照合
- CASE|tests/unit/audit-event-store.test.ts|214|残す|DB create が秘密値を含むエラーを返した際、安定した write error に変換されず詳細が漏れると秘密情報が露出する。lock 失敗を扱う 235 行とは失敗箇所が異なり、書込み処理の catch を代替しない|src/control-server/persistence/audit-event-store.ts:45、src/control-server/persistence/audit-event-store.ts:286、tests/unit/audit-event-store.test.ts:235: 静的照合
- CASE|tests/unit/audit-event-store.test.ts|235|残す|Project lock が競合またはその他の DB エラーで失敗した際、競合だけを安全な再試行信号として扱い、詳細を隠して書込みを開始しない必要がある。誤分類は不要な再試行や競合からの回復失敗を招く。create 失敗の 214 行は lock 時の分類と無書込みを代替しない|src/control-server/persistence/audit-event-store.ts:107、src/control-server/persistence/audit-event-store.ts:178、src/control-server/task-assignment/task-state-repository.ts:1526、tests/unit/audit-event-store.test.ts:214: 静的照合

## Findings

- 報告（未検証）: 実 DB の Audit store テストは専用 DB が利用できない場合に skip される。132 行の削除可否は、削除後もその実 DB ケースを必須検証として実行できることを前提とする。
- 報告（未検証）: 113、193、271 行の削除判断は、固定コミットの src で record validator と汎用 validator の直接製品呼出元が確認できないことに基づく。将来それらを製品経路に接続する場合は、その契約に即した検証が必要。
- 報告（未検証）: 220、237 行は、記載した代替ケースの追加前には削除しない。

## Follow-up

- なし
