# test-case-audit2-cp-runtime-migration-and-measurement-2-small-1 実行Summary

- Task: test-case-audit2-cp-runtime-migration-and-measurement-2-small-1
- Worker: slot-2
- Attempt: c73fafdb-1272-46e1-89ca-b378095d1fd8
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:42:29.058Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の指定21宣言を静的に照合した。3宣言は削除可能、18宣言は残す判断。実DB、実App、外部サービスへの接続やテスト実行は行っていない。

## 変更Path

- なし

## 検証

- CASE|tests/load/artifact-completion-boundary.test.ts|53|削除可|合成Artifactの拒否結果はDONE判定に渡されず、無関係にintegrationConfirmed=falseを設定しているため、Quota拒否と完了不能の因果を検証していない。代替はQuota拒否後の永続件数とDONE遷移を確認するDBケース、および統合未確認の遷移拒否。|tests/load/artifact-completion-boundary.test.ts:53、tests/load/database-persistence-measurement.test.ts:510、tests/load/database-persistence-measurement.test.ts:636、tests/integration/awop-04-11-d3-done-negative-integration.test.ts:252: 静的照合
- CASE|tests/load/artifact-completion-boundary.test.ts|72|削除可|必須Artifactの保存数不足でDONEを拒否し、必要数に達すると許可する経路はDBケースで実際の保存と遷移まで確認される。要件なしの通常DONE判定は既存unitで確認される。|tests/load/database-persistence-measurement.test.ts:632、tests/load/database-persistence-measurement.test.ts:657、tests/unit/awop-04-01-D2-waiting-done-lifecycle.test.ts:205、src/control-server/task-assignment/task-state-lifecycle.ts:796: 静的照合
- CASE|tests/load/artifact-completion-boundary.test.ts|116|残す|Task Plan入力で同種の重複や0件を許すと必須数の解釈が不正になる。近いテストは疎配列とgetter拒否、別のDBテストは正常値の保存を確認しており、同じ異常入力を代替しない。|src/control-server/persistence/task-plan-repository-input.ts:473、src/control-server/persistence/task-plan-repository-input.ts:655、tests/unit/awop-03-06-scope-inclusion.test.ts:61、tests/integration/awop-03-06-task-plan-task-scope.test.ts:403: 静的照合
- CASE|tests/load/authenticated-command-claim-measurement.test.ts|15|残す|認証付きClaim計測で経路、認証ヘッダ、単発送信、結果とcredential非保持が壊れると計測が誤るか秘密が結果へ残る。DB計測は実経路を通すが、このモックが検証する送信条件と非保持をすべて代替するとは限らない。|scripts/load/authenticated-command-claim-measurement.ts:155、tests/load/database-fair-dispatch-measurement.test.ts:452、scripts/load/README.md:416: 静的照合
- CASE|tests/load/authenticated-command-claim-measurement.test.ts|54|残す|外部ホスト、URL内credential、path等を許すと、ローカル専用計測が意図しない宛先に認証付き送信を行う。別クライアントの同種テストは別実装のため代替しない。|scripts/load/authenticated-command-claim-measurement.ts:41、scripts/load/authenticated-command-claim-measurement.ts:175、scripts/load/README.md:416: 静的照合
- CASE|tests/load/authenticated-command-claim-measurement.test.ts|70|残す|不正なversionを計測入口で拒否できないと無効な認証付きClaimが送られ、計測や状態に影響する。送信前にfetchが呼ばれないことを確認する。|scripts/load/authenticated-command-claim-measurement.ts:71、scripts/load/authenticated-command-claim-measurement.ts:155、tests/load/authenticated-command-claim-measurement.test.ts:78: 静的照合
- CASE|tests/load/authenticated-remote-cancel-measurement.test.ts|76|残す|実在するRemote Cancel Claimの計測で認証・経路・単発送信・応答分類やcredential非保持が崩れると、安全な計測と結果の信頼性が損なわれる。DBケースは実経路を通すが送信細部と非保持の代替ではない。|scripts/load/authenticated-remote-cancel-measurement.ts:252、scripts/load/authenticated-remote-cancel-measurement.ts:328、tests/load/database-remote-cancel-result-measurement.test.ts:735: 静的照合
- CASE|tests/load/authenticated-remote-cancel-measurement.test.ts|112|残す|非終端Resultを認証付きで一度だけ正しい経路へ送る計測が壊れると、受理結果や負荷の記録を誤る。Claimとは別の入力・応答であり、DBケースだけではヘッダやcredential非保持を直接確認しない。|scripts/load/authenticated-remote-cancel-measurement.ts:139、scripts/load/authenticated-remote-cancel-measurement.ts:385、tests/load/database-remote-cancel-result-measurement.test.ts:796: 静的照合
- CASE|tests/load/authenticated-remote-cancel-measurement.test.ts|148|残す|stale Resultの409応答に詳細が含まれる場合、認識済み理由だけを保存し詳細を捨てる処理が壊れると、診断結果の誤分類や応答内容の漏出が起きる。|scripts/load/authenticated-remote-cancel-measurement.ts:199、scripts/load/authenticated-remote-cancel-measurement.ts:217、scripts/load/authenticated-remote-cancel-measurement.ts:405: 静的照合
- CASE|tests/load/authenticated-remote-cancel-measurement.test.ts|171|残す|外部宛先または終端成功Resultを受け入れると、計測が意図しないサービスに送信するか、計測対象のRemote Cancel状態を進め得る。送信前の拒否を確認する。|scripts/load/authenticated-remote-cancel-measurement.ts:101、scripts/load/authenticated-remote-cancel-measurement.ts:139、scripts/load/authenticated-remote-cancel-measurement.ts:385: 静的照合
- CASE|tests/load/authenticated-remote-cancel-measurement.test.ts|202|残す|余分な大きいフィールドを持つ不正Claimを送信前に拒否できないと、計測要求の入力境界が崩れる。Result側の不正入力テストは別のparserを通る。|scripts/load/authenticated-remote-cancel-measurement.ts:131、scripts/load/authenticated-remote-cancel-measurement.ts:328、tests/load/authenticated-remote-cancel-measurement.test.ts:210: 静的照合
- CASE|tests/load/authenticated-remote-cancel-measurement.test.ts|225|残す|大きすぎるClaim応答を制限せず読み続けたりClaimとして保持したりすると、計測時のメモリ使用と結果の安全性が損なわれる。他の計測器は別実装。|scripts/load/authenticated-remote-cancel-measurement.ts:156、scripts/load/authenticated-remote-cancel-measurement.ts:361、tests/load/authenticated-command-claim-measurement.test.ts:93: 静的照合
- CASE|tests/load/authenticated-runner-heartbeat-measurement.test.ts|27|残す|認証Heartbeatの経路、単発送信、204応答分類、credential非保持が崩れると実際の生存確認計測を誤る。DB計測は近い実経路だがヘッダと非保持を直接代替しない。|scripts/load/authenticated-runner-heartbeat-measurement.ts:145、tests/load/database-fair-dispatch-measurement.test.ts:609、requirements/12-acceptance-scenarios.md:297: 静的照合
- CASE|tests/load/authenticated-runner-heartbeat-measurement.test.ts|67|残す|許可外の宛先やTaskに紐づくHeartbeatを計測器が送信できると、ローカル専用・非Task計測の境界が崩れる。別計測器の宛先検査は独立実装。|scripts/load/authenticated-runner-heartbeat-measurement.ts:38、scripts/load/authenticated-runner-heartbeat-measurement.ts:68、scripts/load/authenticated-runner-heartbeat-measurement.ts:145: 静的照合
- CASE|tests/load/authenticated-runner-heartbeat-measurement.test.ts|106|残す|異常に大きいHeartbeat応答を制限せず読むと計測時のメモリ使用が増える。ClaimやRemote Cancelの応答制限は別の実装である。|scripts/load/authenticated-runner-heartbeat-measurement.ts:95、scripts/load/authenticated-runner-heartbeat-measurement.ts:194、tests/load/authenticated-command-claim-measurement.test.ts:93: 静的照合
- CASE|tests/load/backup-exclusion-measurement.test.ts|49|残す|Backup捕捉元がlocal-onlyの4種を返した場合、捕捉を拒否しないとBackupに含まれ得る。近いunitはRAW_LOGのgeneration入力を確認するが、capture経路で4種を検証していない。|requirements/13-decisions.md:95、src/control-server/backup/backup-capture.ts:462、src/control-server/backup/backup-capture.ts:821、tests/unit/awop-10-03-c0-backup-generation.test.ts:432: 静的照合
- CASE|tests/load/database-artifact-measurement.test.ts|107|残す|DB URLのhostやhostaddr上書き、別DB名を許すと計測書込みが専用DB以外に向かう可能性がある。単なるURL形式ではなく実行先の安全境界を検証する。|scripts/load/database-artifact-measurement.ts:39、tests/load/database-persistence-measurement.test.ts:274、scripts/load/README.md:456: 静的照合
- CASE|tests/load/database-artifact-measurement.test.ts|129|残す|要求回数が1以下ではQuota境界の両側を測れず、上限超過ではDB書込みが想定より増える。環境入力を計測前に制限する。|scripts/load/database-artifact-measurement.ts:61、scripts/load/database-artifact-measurement.ts:122、tests/load/database-persistence-measurement.test.ts:474: 静的照合
- CASE|tests/load/database-artifact-measurement.test.ts|139|残す|計測器が最初に上限ちょうど、その後に上限超過を送らない、または結果を誤集計すると、Quota計測証拠が不正になる。DBケースは実Repositoryとの接続を確認し、本ケースは送信順とbodyサイズを直接確認する。|scripts/load/database-artifact-measurement.ts:112、scripts/load/database-artifact-measurement.ts:135、tests/load/database-persistence-measurement.test.ts:477、tests/load/database-persistence-measurement.test.ts:775: 静的照合
- CASE|tests/load/database-artifact-measurement.test.ts|175|削除可|各対象はboundaryCase、期待結果、quotaIncluded、サイズなど複数条件が同時に不正な合成fixtureで、いずれか一つの拒否でも成功するためlocal-only除外を実証しない。実Repositoryへのlocal-only種別拒否は206行のテスト、生成fixtureの除外属性はDBケースで確認される。|scripts/load/database-artifact-measurement.ts:85、tests/load/database-artifact-measurement.test.ts:49、tests/load/database-artifact-measurement.test.ts:206、tests/load/database-persistence-measurement.test.ts:419: 静的照合
- CASE|tests/load/database-artifact-measurement.test.ts|206|残す|local-only種別が保存入力に渡されたとき、DB transactionやbody保存に到達するとB-04の保存・Quota除外境界を破る。175行は合成計測fixtureの拒否であり製品Repositoryを検証しない。|requirements/13-decisions.md:95、src/control-server/persistence/artifact-repository-input-validation.ts:285、src/control-server/persistence/artifact-repository-input-validation.ts:535、tests/load/database-artifact-measurement.test.ts:238: 静的照合

## Findings

- 報告（未検証）: 判定は指定コミットの静的証拠に基づく。DB統合テストの成功や実環境の容量・性能は確認していない。
- 報告（未検証）: requirementsへの参照は契約で指定されたspecリポジトリの相対パス、それ以外はcontrol-planeリポジトリの相対パス。

## Follow-up

- なし
