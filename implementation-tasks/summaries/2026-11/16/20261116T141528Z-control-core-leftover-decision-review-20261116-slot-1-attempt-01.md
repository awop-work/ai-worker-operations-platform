# control-core-leftover-decision-review-20261116 実行Summary

- Task: control-core-leftover-decision-review-20261116
- Worker: slot-1
- Attempt: 5b641234-31bd-4fb5-8ebd-b5cf566cd0df
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-16T14:15:28.353Z

## 実行結果

5ファイルの複合条件を検索し、状態・識別子・証跡・副作用の判断が混在する候補を確認した。いずれも可読性の候補であり、条件が長いことだけを根拠とする不具合ではない。全ファイルの周辺処理を連続して読み切れていないため、網羅的なレビューは未完了。

## 変更Path

- なし

## 検証

- 指定5ファイルの行番号付き内容と論理演算子を読み取り専用で確認: 候補と評価順序を確認。出力の一部が切り詰められたため、全周辺処理の確認は未完了。テスト・DB操作・外部接続は実行していない。

## Findings

- 報告（未検証）: 【確認済み候補】src/control-server/persistence/map-snapshot-confirmed-evidence.ts:28 — コピー元と先のバージョンIDが同一か、コピー元の状態が許容範囲か、コピー先がCURRENTかをこの順に短絡評価し、いずれもfalseを返す。呼び出し側はロックと両Mapの取得後、同一のidentity mismatchを送出し、証跡コピーには進まない。IDと状態の判断を分ける際もこの順序を維持する必要がある。
- 報告（未検証）: 【確認済み候補】src/control-server/persistence/map-snapshot-confirmed-evidence.ts:38 — 既存証跡のCONFIRMED状態とrestore generationを同じ条件で判定する。前者が不一致なら後者を評価せずfalseとなり、呼び出し側はlineage mismatchを送出する。所有者などの後続照合や新規作成には進まない。
- 報告（未検証）: 【確認済み候補】src/control-server/workflow/task-workflow-production-persistence.ts:146 — 発行済みCommand Evidenceのtask ID、execution ID、restore generation、非同期digest計算を順に評価する。先行する識別子・世代が不一致ならdigestは計算されず、いずれの不一致も同じエラーとなる。識別子・世代と内容完全性を分ける際はawaitの実行条件を保つ必要がある。
- 報告（未検証）: 【確認済み候補】src/control-server/workflow/task-workflow-production-persistence.ts:321 — 認可結果がAUTHORIZEDでない場合は状態を読まずnullを返し、認可済みの場合だけ現在のTask表示状態がREVIEWかを確認する。どちらもSnapshot読取以降へ進まない。認可と状態の判断を明示する余地がある。
- 報告（未検証）: 【確認済み候補】src/control-server/workflow/task-workflow-production-persistence.ts:358 — 既存の配送済みEvidenceについてTask、Execution、Contract、restore generation、pending Evidence IDを順に照合する。不一致ならnullを返し、全て一致した場合だけ観測を追加してnullを返す。配送の識別情報と参照元の照合を分ける場合も、観測追加前の順序を保つ必要がある。
- 報告（未検証）: 【確認済み候補】src/control-server/workflow/integration-confirmation-contract.ts:771 — Evidenceのsourceを読みREMOTE_BASEか確認し、一致した場合だけoutcomeを読みCONFIRMEDか確認する。不一致はいずれもEVIDENCE_UNCONFIRMEDとなり、後続のcontent解析に進まない。sourceと確認結果は別の意味を持つ。
- 報告（未検証）: 【確認済み候補】src/control-server/workflow/integration-confirmation-contract.ts:983 と :998 — Runner結果のWAITING／CONFIRMED各分岐で、状態、確認フラグ、次アクション、reasons・evidenceの有無を左から短絡評価する。条件不成立時は同じRUNNER_RESULT_UNCONFIRMEDだが、必須プロパティのread自体が失敗する場合のエラーもある。分割時はreadとhasOwnの順序を変えず、WAITING時のreasons解析およびCONFIRMED時のEvidence解析へ進む条件を保つ。
- 報告（未検証）: 【確認済み候補】src/control-server/conflict/conflict-review-contract.ts:382 — contract、taskImpacts、mapVersions、evidenceRefsをSnapshotとこの順にJSON比較する。最初の不一致で後続比較を省略してVERSION_MISMATCHを送出し、その後のartifact／audit参照の解析には進まない。異なる内容の整合判断を個別に示す余地がある。
- 報告（未検証）: 【確認済み候補】src/control-server/conflict/conflict-review-contract.ts:437 — schemaVersionを先に読み、不一致ならcontractVersionを読まずRESULT_INVALIDを送出する。双方が一致した場合だけ参照の解析へ進む。二つのバージョン判断を分ける場合も読取順と失敗時の挙動を保つ。
- 報告（未検証）: 【確認済み候補】src/control-server/persistence/task-contract-approval/store.ts:533 — CLI再試行時、command本体とpayloadのoperationをこの順に照合し、不一致ならconflictを返す。後続のdecision、entry point、識別子、世代および既存approvalの検査には進まない。外側とpayloadの操作種別の判断を個別に示せる。
- 報告（未検証）: 【未確認範囲】全5ファイルについて論理演算子の検索は行ったが、出力切り詰めにより各ファイルの全行と全呼び出し文脈を連続して確認できていない。特にstore.tsのトランザクション全体、integration-confirmation-contract.tsのcontent解析全体、task-workflow-production-persistence.tsのFinalizer準備全体について、上記に挙げた箇所以外の候補の有無は未確定。

## Follow-up

- 未確認部分をファイルごとに小さい行範囲へ分割して再読し、候補の網羅性と周辺の失敗・副作用順序を確認する。
