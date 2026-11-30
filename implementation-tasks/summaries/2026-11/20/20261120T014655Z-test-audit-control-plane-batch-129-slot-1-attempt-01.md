# test-audit-control-plane-batch-129 実行Summary

- Task: test-audit-control-plane-batch-129
- Worker: slot-1
- Attempt: 18983e5a-018e-44a8-b6cd-22cb3981363e
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T01:46:55.868Z

## 実行結果

静的調査の結果、対象にはtest宣言8箇所、実行時登録9ケースがある。主分類はA 9、B–F・U 0。分類はテスト単位であり、各テスト内の全assertionが同じ価値を持つという意味ではない。実行・変更・外部接続は行っていない。

## 変更Path

- なし

## 検証

- 静的読取のみ: 対象ファイル全体、CI・test discovery、正式Ticketおよび関連integrationの該当部分を確認。テスト実行なし。

## Findings

- 報告（未検証）: 判定根拠: 正式Ticket implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-03-C0-I2-task-group-display-read-binding.md:26-35,46-59 はserver-owned binding、Project境界、stale・不正値のfail-closed、再読込のidempotencyおよびunit検証を要求する。以下のパスはcontrol-plane基準。Aは当該ケースの重要な検出内容を根拠とする暫定的な保持判断であり、全Repositoryのあらゆるテストとの完全な非重複を証明したものではない。
- 報告（未検証）: tests/unit/awop-09-03-c0-i2-task-group-display-read.test.ts:274 — A: server-owned sourceのProject、Task Group、表示名、version正規化と、対応groupからのbinding candidate生成を検出。sourceCreatedAtは同値で別Date参照も検査するが、参照コピー自体は内部詳細寄りであり、A判断の主根拠ではない。
- 報告（未検証）: tests/unit/awop-09-03-c0-i2-task-group-display-read.test.ts:289 — A: credential風表示名と絶対pathの拒否、異なるProject・Task Groupの拒否、古いversion拒否をそれぞれのerror codeで検出する複合ケース。1件の登録に5つの異なる失敗入力を含む。
- 報告（未検証）: tests/unit/awop-09-03-c0-i2-task-group-display-read.test.ts:329 — A: 発行済みsourceの再bindが同じprojectionに収束し、group読取とtask読取が一致、source/rawLogを公開せず、group/taskを変更しないことを検出。fake transactionは呼出し側thisも検査する。create/update呼出し数は補助的な内部観測。
- 報告（未検証）: tests/unit/awop-09-03-c0-i2-task-group-display-read.test.ts:363 — A: Projectをまたぐ読取、別Projectにのみ存在するgroup、存在しないgroup、ungrouped taskがnullになることを検出。Project境界と推測しない読取という異なる入力を一つにまとめている。
- 報告（未検証）: tests/unit/awop-09-03-c0-i2-task-group-display-read.test.ts:404 — A: durable groupの更新後のstale read、同versionで異なる名前のduplicate bind、不正な保存名のinvariant違反、別Projectからのbind拒否をそれぞれerror codeで検出する複合ケース。
- 報告（未検証）: tests/unit/awop-09-03-c0-i2-task-group-display-read.test.ts:451 — A: 未発行の生payloadと発行済みsourceの構造コピーの双方がsource missingとして拒否されることを検出し、callerによるserver-owned provenanceの偽装を防ぐ。
- 報告（未検証）: tests/unit/awop-09-03-c0-i2-task-group-display-read.test.ts:470 — A: durable groupがversion 1に進んだ場合、新しい表示名とversionを反映しbinding IDを維持する更新を検出。create/update回数は補助的観測で、version進行時の結果を重視する。
- 報告（未検証）: tests/unit/awop-09-03-c0-i2-task-group-display-read.test.ts:497-545 — 1宣言からsucceedsOnRetry=[true,false]の2ケースを登録。true: 'optimistic binding conflict retries successfully' はA、最初の競合後に再試行しversion 1を返す回復を検出、2回試行と保護signalも検査。false: 'optimistic binding conflict stops after three attempts' はA、競合継続時に3回でversion conflictを返す有限retry/fail-closedを検出、保護signalも検査。signalのReflect.setや正確な試行数は内部実装寄りのassertionを含むが、回復・失敗の観測結果は重要。
- 報告（未検証）: 代替境界: tests/integration/awop-09-03-c0-i2-task-group-display-read.test.ts:270-353 は実Prisma transactionで再bind、group/task読取、project拒否、staleを検査するが、DB利用可能時に限り実行される（同:270-271）。unitの複合ケース全体と全入力・故障が一致することも確認できないため、これを根拠にBとはしない。対象unitはfake DBであり、実DB境界の重複を示すEにも当たらない。
- 報告（未検証）: CIの静的経路: .github/workflows/ci.yml:3-5,18-39 のPR・手動実行のcheckはRUN_DATABASE_INTEGRATION=0でnpm run checkを実行する。package.json:45,51-53、tsconfig.control-plane-tests.json:38-70、scripts/quality/run-compiled-tests.ts:44-60,71-85,98-125 により対象unitはcompile後にregular test discovery対象。scripts/quality/database-gate-test-paths.ts:11-13,126-153 の除外はintegrationパスに限られ、対象unitは除外されない。skip条件は対象test内にない。ただしCI実行成功は未検証であり、実行条件と価値は別軸で重なり得る。
- 報告（未検証）: 基準commit 926772ffe2e8b13644de942190671860012db6c7 は依頼側提示値。独立したHEAD・差分確認は実施しておらず、後続変更の有無は未検証。旧audit分類は参照していない。

## Follow-up

- なし
