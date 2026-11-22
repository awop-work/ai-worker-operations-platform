# test-audit-runner-batch-044 実行Summary

- Task: test-audit-runner-batch-044
- Worker: slot-2
- Attempt: ba821c4e-49c1-4da3-8b5e-a3af124f04ce
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T19:41:27.241Z

## 実行結果

静的監査: test宣言16件、Nodeに登録される実行ケース16件。主分類はA 10、C 1、U 5、B/D/E/F 0。ループ内の入力は独立したtest登録ではない。テスト実行・ファイル変更はしていない。baselineはceec19caf5a86c11c8bd5c9709473338aa5586aeと一致。

## 変更Path

- なし

## 検証

- 静的読取: 対象3ファイル、package.json、tsconfig.test.json、.github/workflows/ci.yml、関連テストおよびrequirements: 完了。test実行は禁止されているため未実施。HEAD参照先は指定baselineと一致。

## Findings

- 報告（未検証）: 実行条件: package.json:21-23とtsconfig.test.json:7により3ファイルはunit収集対象。.github/workflows/ci.yml:17-19,72-76ではmacOS ARM64上でコンパイル後にunitを実行する。Host:224のdarwin条件は通常CIで満たされるが、ジョブ到達・成功の実績は未検証。実行可否とテスト価値は別軸であり、条件付き実行自体はDではない。
- 報告（未検証）: tests/unit/awop-05-11-c6-r10-vm-task-host.test.ts:20 A — 子processのstderrから固定診断phaseだけを抽出し、start/resultの観測、mode不正時のHost state解放拒否と修正後の解放を検査。診断抽出とresource安全性が同一testに混在する。
- 報告（未検証）: tests/unit/awop-05-11-c6-r10-vm-task-host.test.ts:116 A — 実子processのevent channelで正しいframeを渡し、不正version以降を止めつつ結果を受け取る。events配列の正しいeventとundefined、NORMAL_EXITとstate解放を検査。認証済みという名前だけで暗号認証の実機検証とは断定しない。
- 報告（未検証）: tests/unit/awop-05-11-c6-r10-vm-task-host.test.ts:224 A — macOS限定でSwift Hostを実際にcompileし、Runner requestの受理からGuest起動前の停止と個別decode guardを検査。実Host固有の境界の代替は確認できずEとしない。1登録内の9反復パラメータ: file-mode、directory-mode、schema、identity、command、worktree-path、worktree-directory、worktree-marker、worktree-command。各入力でexit 64と個別phase列を確認する。
- 報告（未検証）: tests/unit/awop-05-11-c6-r10-vm-task-os-boundary.test.ts:27 U — test-only activation欠落/余分なキーとmutable Host portを拒否。fixture専用の防護だが、製品契約として必須か他testと同一かは未確定。
- 報告（未検証）: tests/unit/awop-05-11-c6-r10-vm-task-os-boundary.test.ts:62 U — Host assertValidの例外を一般化したunavailableに変換し詳細を隠す。test-only port経由であり必要性・代替の一意性は未確定。
- 報告（未検証）: tests/unit/awop-05-11-c6-r10-vm-task-os-boundary.test.ts:79 U — startup上限180000msを超える180001を拒否。test-only Host設定の仕様上の重要性は未確認。
- 報告（未検証）: tests/unit/awop-05-11-c6-r10-vm-task-os-boundary.test.ts:92 U — cleanup上限超過90001を拒否。test-only Host設定であり、上限自体の要件と代替は未確認。
- 報告（未検証）: tests/unit/awop-05-11-c6-r10-vm-task-os-boundary.test.ts:105 U — test-only Guest deadline 30000を受け入れ30001を拒否。fixture専用上限の必要性と重複は未確認。
- 報告（未検証）: tests/unit/awop-05-11-c6-r10-vm-task-os-boundary.test.ts:128 A — Guest result/stop lifecycleが片方しかないboundaryをTask開始前に拒否し、安全なcleanup契約を守る。
- 報告（未検証）: tests/unit/awop-05-11-c6-r10-vm-task-os-boundary.test.ts:153 A — outcome・exit・認証channel・releaseの組合せを検査。1登録内18反復の(outcome, exit, accepted): (COMPLETED,null,F),(COMPLETED,0,T),(COMPLETED,1,F),(FAILED,null,T),(FAILED,0,F),(FAILED,1,T),(TIMED_OUT,null,T),(TIMED_OUT,0,F),(TIMED_OUT,1,F),(CANCELED,null,T),(CANCELED,0,F),(CANCELED,1,F),(FAILED,255,T),(FAILED,-1,F),(FAILED,256,F),(FAILED,1.5,F),(FAILED,'1',F),(UNKNOWN,0,F)。別途unreleased・wrong channel・不整合exit・正常FAILEDの詳細結果を検査。
- 報告（未検証）: tests/unit/awop-05-11-c6-r10-vm-task-os-boundary.test.ts:200 A — Host control state保持時は結果をblockしつつ、確認済みGuest stopをSAFE_STOPとして保持する。resource解放と停止の区別を検出。
- 報告（未検証）: tests/unit/awop-07-12-r6-production-host.test.ts:23 A — installed serviceで保存されたRunner ID、origin、restore generation、schemaとsession IDがconnectに構成され、サービスが起動することを確認。通信はmockで永続化の再起動実証ではない。
- 報告（未検証）: tests/unit/awop-07-12-r6-production-host.test.ts:100 A — 保存generation 7に対するoverride 6を輸送開始前に拒否しfetch回数0を確認。stale generationの別message authorization testは入口が異なりBの根拠にならない。
- 報告（未検証）: tests/unit/awop-07-12-r6-production-host.test.ts:155 C — compositionのproducerにpublish関数が存在し、構成時にpublicationがないことしか検証しない。タイトルのWorktree-backed接続や実際のpublishは検証せず、主に内部配線の形状を確認する。tests/integration/awop-07-12-r6-production-entrypoint.test.ts:43-57,112-123は別factoryを明示注入するため同一境界の代替とは断定しない。
- 報告（未検証）: tests/unit/awop-07-12-r6-production-host.test.ts:226 A — connect、checkpoint reconciliation、host callback、disconnectの順序を確認。再接続時の安全確認をcallback前に行う公開ライフサイクルであり、単なるmock順序として削除しない。
- 報告（未検証）: tests/unit/awop-07-12-r6-production-host.test.ts:307 A — 未完了intentを持つingress journalと別reconciler journalを渡してもunsafe reconciliationを拒否しrunを呼ばずdisconnectする。legacy/untyped入力で安全なjournal共有を検査。
- 報告（未検証）: 要件根拠: spec requirements/05-local-runner.md:102,119,125は再接続時の整理・Checkpoint/Worktree/操作履歴照合と安全確認を要求し、同:155-161はWorktree・credential・network境界を規定。requirements/12-acceptance-scenarios.md:227-229は復元前世代の失効とstale result拒否を規定。個々のfixture閾値や他テストとの一意性までは規定しない。
- 報告（未検証）: B/Eには同一入力境界・観測結果・故障を検出する具体的代替が必要だが、本調査では確認できなかった。Fの互換性・動的参照の網羅証明もない。Aは対象ごとの重要な検出経路を根拠にした暫定的な保持判断で、全repositoryに同一検出が存在しない証明ではない。

## Follow-up

- なし
