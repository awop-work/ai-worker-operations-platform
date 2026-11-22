# test-audit-control-plane-batch-107 実行Summary

- Task: test-audit-control-plane-batch-107
- Worker: slot-1
- Attempt: 6488afb7-10d6-4179-a745-d63e85015060
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T01:23:35.509Z

## 実行結果

静的調査による分類: 宣言14件、登録される実行時テスト14件。A=11、B=1、C=0、D=0、E=0、F=0、U=2。ループはテスト本体内にあり、追加のテスト登録はない。実行状態と検出価値は別軸であり、CIで実行対象となることはA評価を意味しない。基準コミットは指定された926772ffe2e8b13644de942190671860012db6c7で、別のHEADを示す証拠は確認していないが、Gitによる独立検証は行っていない。

## 変更Path

- なし

## 検証

- 静的読取のみ: 対象ファイル、CI設定、コンパイル対象、テスト探索器、関連テスト、正式Ticketを確認。契約に従いテストやコマンド実行はしていない。

## Findings

- 報告（未検証）: 根拠: specのimplementation-tasks/07-conflict-and-gates/tickets/AWOP-07-01.md:31-43は必須Version、Project整合、順序非依存hashを要求し、AWOP-07-02.md:31-44は未知情報の安全側判定、Snapshot決定性、順序・対称性、削除と追加の否定試験を要求する。
- 報告（未検証）: tests/unit/awop-07-01-conflict-input.test.ts:49 — U: 有効入力のprojectId、version、MapNode属性を確認し、入力・配列・ネストのfreezeも検査。固定Snapshotに関連するが、このfreeze表現の独自性や公開契約としての必須性は確証不足。
- 報告（未検証）: tests/unit/awop-07-01-conflict-input.test.ts:72 — A: 必須6フィールド欠落のMISSING_FIELDと、schemaVersion不正、空repositories、taskId/identityKey欠落、mapKind不正の拒否を検査。各失敗でevaluateのcode/fieldとvalidateの非詳細エラーも確認。
- 報告（未検証）: tests/unit/awop-07-01-conflict-input.test.ts:105 — A: 別projectIdを持つmapVersionをPROJECT_SCOPE_VIOLATION/projectIdで拒否する境界。
- 報告（未検証）: tests/unit/awop-07-01-conflict-input.test.ts:112 — A: 入力repositoriesにないrepositoryIdを参照するimpactをREFERENCE_INTEGRITY_VIOLATION/repositoryIdで拒否。
- 報告（未検証）: tests/unit/awop-07-01-conflict-input.test.ts:124 — A: context外taskIdの拒否に加え、同じ不正入力のhash生成も拒否し、安全なエラーメッセージを返す。
- 報告（未検証）: tests/unit/awop-07-01-conflict-input.test.ts:133 — A: path順とオブジェクトキー順の変更でhashが同じことを検証。ただしrepositoriesとtaskImpactsは各1要素でreverseが無操作のため、コレクション順の保証はこのテストでは検出できない。
- 報告（未検証）: tests/unit/awop-07-01-conflict-input.test.ts:151 — A: validated impactのMapNode種類を確認し、identityKey変更でhashが変わることを検証。mapKind/nodeKindの変更自体のhash反映は検証していない。
- 報告（未検証）: tests/unit/awop-07-01-conflict-input.test.ts:169 — A: crypto不在とdigest例外の両方で、native Errorと固定された非詳細メッセージを検査し内部digestエラーを露出しない。prototype/name/codeの検査は本質的な情報秘匿保証より細かい。
- 報告（未検証）: tests/unit/awop-07-01-conflict-input.test.ts:189 — A: Decision identityがsha256形式のinputHashを用い、IDにhashを保持し、生のrepository/pathを含まないことを検証。
- 報告（未検証）: tests/unit/awop-07-02-determinism-unknown.test.ts:69 — A: semantic metadataのないNode対既知APIがreview/unknownとなりNO_CONFLICTにならず、左右入替でも結果全体が同じことを検査。tests/unit/awop-07-02-semantic-impact.test.ts:147もmissing/ordinaryのreviewを検査するが、未知入力の左右入替は同じようには検証しない。
- 報告（未検証）: tests/unit/awop-07-02-determinism-unknown.test.ts:85 — B: MODIFYのbeforeにはAPI semantic情報がありafterが空の部分遷移をreview/unknownへ送る。代替はtests/unit/awop-07-02-semantic-impact-review.test.ts:242-260のpartial対完全MODIFYで、同じsemantic遷移の欠落・decision・unknownを検査。対象側のnot-NO-CONFLICTはreviewとの等値から重複する。path設定には差があり、物理scope固有の振る舞いを対象としているなら再評価が必要。
- 報告（未検証）: tests/unit/awop-07-02-determinism-unknown.test.ts:102 — A: DELETEとADDの同じAPI semantic契約の組合せを競合・INCOMPATIBLE_CONTRACTとし、左右入替でも同一結果であることを検査。tests/unit/awop-07-02-semantic-impact-review.test.ts:172はDELETE×MODIFYとADD×MODIFYであり同じ組合せではない。
- 報告（未検証）: tests/unit/awop-07-02-determinism-unknown.test.ts:124 — A: 左右の複数impactと左のfeature semantic配列の順序を同時に反転し結果全体が同じことを検査。12回の反復は同一の反転を繰り返すだけで、12種類の順列や独立した順序変更を検証しない。
- 報告（未検証）: tests/unit/awop-07-02-determinism-unknown.test.ts:168 — U: 手製のSnapshot形状を渡して同一結果と結果/evidenceのfreezeを検査。tests/unit/awop-07-02-semantic-impact.test.ts:165-177はvalidated inputの同一結果と同じfreezeを検査するが、Snapshotラッパー境界は異なるためBと断定しない。
- 報告（未検証）: ループ展開: :72の欠落項目はrepositories、taskContractVersion、taskImpacts、mapVersions、analysisScopes、queueの6値、いずれも1登録内の断言群。:169はcrypto=undefinedとdigestが例外を投げるstubの2値、1登録内。2番目のファイル:150はiteration=0..11で同一変換を12回評価する1登録。ループ外の動的テスト登録・パラメータ展開はない。
- 報告（未検証）: CIの静的経路: .github/workflows/ci.yml:18-39のregular checkはPRとworkflow_dispatchでnpm run checkを呼ぶ。package.json:51-53はコンパイル後test:run:regularを呼び、tsconfig.control-plane-tests.json:69が両unitファイルを含む。scripts/quality/run-compiled-tests.ts:44-60,80-86,98-122がcompiled .test.jsを収集・実行し、scripts/quality/database-gate-test-paths.ts:11-13,126-152の除外はintegrationパスのみ。両ファイルにskip条件はなく、静的にはCI実行対象。実際のCI結果・テスト成否は未確認で、Dとする根拠はない。

## Follow-up

- なし
