# test-audit-protocol-batch-012 実行Summary

- Task: test-audit-protocol-batch-012
- Worker: slot-1
- Attempt: 7e38742c-b734-46b8-87f0-87fe9d9e18e3
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-11-19T15:07:36.026Z

## 実行結果

静的監査の結果、tests/task-transport.test.ts は test 宣言18件、登録される実行ケースも18件。主分類は A 11、C 1、U 6、B/D/E/F 0。ループはすべてテスト本体内の反復であり、追加のケース登録ではない。実行状態と価値分類は重なり得るため区別した。実行・変更・外部接続は行っていない。

## 変更Path

- なし

## 検証

- 静的確認: tests/task-transport.test.ts、runner-api/task-transport.ts、package.json、.github/workflows/ci.yml、tests/boundary-entrypoints.test.ts、requirements/06-task-assignment.md: 18宣言を手動確認。ループはケース内反復。テスト実行なし。
- テスト・CI・git 実行: 未実行。タスクは読み取り専用かつテスト実行禁止。

## Findings

- 報告（未検証）: 実行条件: package.json:60-65 の npm test は build、型検査後に tests/*.test.ts を node --test で実行する。.github/workflows/ci.yml:3-8,16-18,38-39 では PR と main への push で self-hosted macOS ARM64 runner 上の npm test を実行する。条件が絶対に満たされない証拠はなく、実際の CI 実行や成功は未確認。
- 報告（未検証）: tests/task-transport.test.ts:25 U — 不正 claim の {ok:false} と安全な Error を検査し、Object.freeze 例外の変換も検査する。前者は公開失敗契約、後者は内部障害注入であり、ケース全体の一意性・価値は未確定。
- 報告（未検証）: tests/task-transport.test.ts:97 A — HTTPS_PULL、claim/messages の固定 URL と endpoints 集約を検査。tests/boundary-entrypoints.test.ts:47-65 は個別定数を重複検査するが集約オブジェクトは検査せず、ケース全体の B 代替ではない。
- 報告（未検証）: tests/task-transport.test.ts:107 A — claim の正規化・結果 API・serialize・freeze と、クライアント選択 projectId の拒否を検査。
- 報告（未検証）: tests/task-transport.test.ts:128 A — CLAIMED/EMPTY/PAUSED、理由コード不備・未定義値、追加 command フィールド拒否と serialize を検査。
- 報告（未検証）: tests/task-transport.test.ts:182 A — all parser の command/result/event/artifact/git-operation-report/heartbeat、ingress の result/event/artifact/git-operation-report/heartbeat の往復と ingress command 拒否を一つのケースで検査。各反復は独立登録ではない。
- 報告（未検証）: tests/task-transport.test.ts:226 A — idle heartbeat と task-scoped lease の識別・往復、および scope と repositoryId の不整合を拒否する。
- 報告（未検証）: tests/task-transport.test.ts:318 A — CLI availability の runner/session/generation 位置、payload 内の重複 ID 不在、serialize と凍結を検査。
- 報告（未検証）: tests/task-transport.test.ts:338 A — CLI availability に repositoryId、payload token、localPath、runnerId を各々追加して拒否する4反復。各反復は独立登録ではない。
- 報告（未検証）: tests/task-transport.test.ts:380 A — [command,commandId,resultId]、[result,resultId,commandId]、[event,eventId,artifactId]、[artifact,artifactId,eventId] の各組について ID 欠落・異種 ID 拒否と正しい ID の許容、加えて heartbeat の synthetic commandId 拒否を検査。
- 報告（未検証）: tests/task-transport.test.ts:417 U — version 2、extra field、projectId undefined、digest 不正、schemaVersion 2、payload kind 不一致、アクセサ・symbol の拒否と安全なエラーを検査する意図。ただし envelope() で置換した4入力は resultId も欠落するため、対象フィールドの検証を外しても失敗し得る（tests/task-transport.test.ts:39-59,418-433、runner-api/task-transport.ts:518-524）。ケース全体は version 等の有効な検査を含むので D とは断定しない。エラー非漏洩の正規表現も、入力に当該文字列がなく単独では漏洩検出の根拠が弱い。
- 報告（未検証）: tests/task-transport.test.ts:463 A — credential、token、rawLog、repositoryUrl、localPath、access_token、authToken、api_token、raw_log、local_path をトップレベルと result payload の両方に入れて拒否する10反復、各2 assertion。
- 報告（未検証）: tests/task-transport.test.ts:494 A — command/result serializer の operationId と payloadDigest 保持、および出力の指定された禁止語不在を検査。:182 のラウンドトリップは同一入力・観測結果の代替とは断定できない。
- 報告（未検証）: tests/task-transport.test.ts:511 U — claim/ingress proxy の読み順、getter 例外の変換、禁止 payload、descriptor 例外伝播と prototype 例外変換を混在検査。読み順は内部詳細だが ingress の想定外例外伝播は runner-api/task-transport.ts:672-677 に記載された公開境界であり、全体を C としない。
- 報告（未検証）: tests/task-transport.test.ts:545 A — CLI availability payload 不正時の例外伝播、余分な repositoryId の {ok:false}、正常値の成功を検査。公開 result API の例外境界は runner-api/task-transport.ts:621-629,672-677 に示される。
- 報告（未検証）: tests/task-transport.test.ts:556 U — claim の runnerId 空・restoreGeneration -1、および envelope の schemaVersion 0、operationId 空、payloadDigest bad、restoreGeneration -1、payload undefined、projectId/taskId/executionId/runnerId/resultId 空を反復検査し、Error constructor 未呼出も検査。公開拒否と内部実装上の生成回数が混在するため全体の優先度は未確定。
- 報告（未検証）: tests/task-transport.test.ts:578 C — claim の runnerId/sessionId/restoreGeneration null ごとの途中停止読み順と envelope の schemaVersion→operationId 読み順を proxy で固定。拒否自体は確認するが、中心的な回帰検出対象は private read order。
- 報告（未検証）: tests/task-transport.test.ts:603 U — claim result・claim response・command parser の descriptor 例外伝播、nested envelope getter の {ok:false}、command getter 例外伝播を検査。3 parser の反復は別ケース登録ではない。公開例外境界と proxy の実装詳細が混在し、契約上の必要性は未確定。
- 報告（未検証）: tests/task-transport.test.ts:621 U — JSON.stringify が undefined または例外のとき公開 Error へ変換されることと Error 構築1回を検査。失敗変換は公開観測可能だがグローバル mock の人工的障害と構築回数が混在し、価値は未確定。
- 報告（未検証）: 分類は各 test 全体に付与したもので、内部 assertion ごとの価値や欠陥を隠すものではない。B/E は一致する入力境界・観測結果・故障を検出する完全な代替を確認できず、F は互換性と動的参照を含め廃止を立証できない。要件 requirements/06-task-assignment.md:29-43 は claim と Runner 境界の重要性を示すが、これらの protocol 単体テストが認可や原子性を実証するとは扱わない。
- 報告（未検証）: 基準は指定の 81074ac10f0502472cc7f7ffb7597814b71e4a0d。提供された開始時 git status は短縮版 81074ac を示すが、現 snapshot の完全な commit ID・作業ツリー状態は独立検証していない。後続変更の証拠は確認していない。

## Follow-up

- tests/task-transport.test.ts:417 の envelope 置換に適切な resultId を付与し、各対象フィールド単独の不正が拒否されるか別途検証することを推奨する。
- U 6件は公開例外・安全な失敗の契約範囲と、proxy 読み順・global mock に依存する assertion の扱いを仕様所有者が確認する。
