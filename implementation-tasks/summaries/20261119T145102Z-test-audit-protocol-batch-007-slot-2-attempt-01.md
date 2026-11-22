# test-audit-protocol-batch-007 実行Summary

- Task: test-audit-protocol-batch-007
- Worker: slot-2
- Attempt: df295d4b-7b81-415e-8635-44b3ed851b8d
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-11-19T14:51:02.484Z

## 実行結果

静的調査で対象ファイルの19宣言・通常19実行ケースを分類: A=19、B=C=D=E=F=U=0。ループはすべてテスト本体内であり、新たなテスト登録を生成しない。分類はケース全体を単位とし、一部のassertionの重複可能性や実行状況は別途記載する。

## 変更Path

- なし

## 検証

- 静的閲覧: 対象test、package.json、.github/workflows/ci.yml、関連test、要件・正式Ticket: 19件を手動列挙。登録を生成するループは0件。実行・型検査・CI確認は依頼上実施していない。

## Findings

- 報告（未検証）: 根拠: protocol/tests/repository-scope-assessment.test.ts:3-9 は配布entrypointの公開parserを使用。spec/requirements/03-request-contract.md:86-90,171-175 は完全Snapshot、資源上限での拒否、未提供理由、scope最小化、正規pathを要求。spec/implementation-tasks/03-request-contract/tickets/AWOP-03-09-repository-scope-assessment.md:24-33 と AWOP-03-14-map-evidence-continuity.md:17-29 は互換性とMap根拠の条件を定める。
- 報告（未検証）: CI: protocol/package.json:60-65 のnpm testはbuildと型test後に tests/*.test.ts をNode test runnerへ渡し、protocol/.github/workflows/ci.yml:3-8,16-19,33-39 はPRとmain pushで実行する。対象にskip/onlyや条件付き登録は見当たらない。ただしself-hosted runnerの可用性、build/typecheck成功、timeout内完了は未確認。実行対象であることと、実際に実行済みか・検出価値があるかは別。
- 報告（未検証）: protocol/tests/repository-scope-assessment.test.ts:27 A — multilineのreason/unchangedImpact/requiredChanges reasonを保持し、改行入りID・制御文字・改行入りpathを拒否。文章と識別子の公開境界を同時に保護する。
- 報告（未検証）: protocol/tests/repository-scope-assessment.test.ts:37 A — unavailableReasonを3種類それぞれ受け入れてContext3に保持・freezeし、同時に未確定nodesとtruncatedを拒否。ループ引数: NOT_ANALYZED、DRAFT_PENDING_CONFIRMATION、CONFIRMED_MAP_UNAVAILABLE。3反復だが1 runtime case。
- 報告（未検証）: protocol/tests/repository-scope-assessment.test.ts:51 A — 利用不可Mapで旧形式のunavailableReason省略をunknownとして維持し、利用可能Mapにも補完しない。parsedの2要素についてown property不在を確認。既存Context互換の検出。
- 報告（未検証）: protocol/tests/repository-scope-assessment.test.ts:58 A — 不正な未提供理由6値、提供可能Mapへの理由、余分な文字列・symbol key、accessorを拒否し、getter無実行を確認。ループ値はUNKNOWN、空文字、null、undefined、1、理由object。
- 報告（未検証）: protocol/tests/repository-scope-assessment.test.ts:73 A — Aのみ変更しBをreference-onlyとするdraftを受け入れ、repositoryIdsと両assessmentを保持し配列freezeを検査。複数Repositoryの公開契約に対する正常系。
- 報告（未検証）: protocol/tests/repository-scope-assessment.test.ts:81 A — 単に許可済み・関連するBをCHANGE_REQUIRED根拠なしにrepositoryIdsに加えたdraftを拒否。scope最小化の負例。
- 報告（未検証）: protocol/tests/repository-scope-assessment.test.ts:84 A — AWAITING_REQUESTER_APPROVAL snapshotからの新規contract draftを拒否。protocol/tests/repository-impact-analysis.test.ts:42-48は同状態でのread-only impactを別入口で受け入れるため、同一境界の重複ではない。
- 報告（未検証）: protocol/tests/repository-scope-assessment.test.ts:87 A — 両Repositoryに変更必要性・対応scope・Map nodeがある場合のA+B draft正常系を受理。単一Repository正常系では検出できない複数対象の結合を検査。
- 報告（未検証）: protocol/tests/repository-scope-assessment.test.ts:91 A — assessment省略および4変更を拒否。ループ: UNCERTAINかつ変更/AC空、空reason、空unchangedImpact、範囲外acceptanceCriterionIndexes [1]。いずれも1 test内のassertion。
- 報告（未検証）: protocol/tests/repository-scope-assessment.test.ts:97 A — stale/null mapVersion、他Repositoryのnode、異なる変更path、Map消失、allowedRepositoryIds不一致をdraft境界で拒否。4変更はそれぞれold-map、null、node-b、another/file.ts。impact用の protocol/tests/repository-impact-analysis.test.ts:29-34 は別parser・別入力なので丸ごとBにはできない。
- 報告（未検証）: protocol/tests/repository-scope-assessment.test.ts:104 A — 実在directoryを根拠に新規子fileをdraftでき、scopeがdirectory自体ではrequiredChangesと一致せず拒否されることを確認。
- 報告（未検証）: protocol/tests/repository-scope-assessment.test.ts:110 A — Mapとassessmentの両境界で絶対/脱出/.env等のpathを拒否し、assessment accessor・重複assessment・513 nodesも拒否。path反復は [local path omitted]
- 報告（未検証）: protocol/tests/repository-scope-assessment.test.ts:120 A — assessmentなしの旧Contract、Context 1/2とそれらからのlegacy draftを受け入れ、version 2にversion 3のrepositoryMapsが付く不正入力を拒否。互換性境界。
- 報告（未検証）: protocol/tests/repository-scope-assessment.test.ts:138 A — Context3で50,000 graph nodesと100,000 relationsを末尾まで保持し、末尾nodeでimpact参照可能なこと、末尾の架空relation・node超過・relation超過を拒否することを確認。graphNodesは0..49,999、relationsは0..99,999を生成するがテスト登録は1件。大きなunit境界だが対応する同一保証の安価な代替が示されていないためEとはしない。
- 報告（未検証）: protocol/tests/repository-scope-assessment.test.ts:167 A — 4 Map×50,000 nodesの合計上限と最終node保持、合計超過・単一kind 50,001・repository数上限+1の拒否を検査。Array.fromはfixture生成でテスト登録ではない。
- 報告（未検証）: protocol/tests/repository-scope-assessment.test.ts:177 A — 33,000 nodesのdescriptionを調整してJSONがちょうど64MiBとなる受理例と1 byte超過の拒否例を検査。大規模だが単なる重複とする同一境界の代替証拠なし。
- 報告（未検証）: protocol/tests/repository-scope-assessment.test.ts:191 A — 日本語文字列のUTF-8 byte数が文字列長と異なる場合、各Map単独受理・2 Map合計で上限超過拒否を検査。前のASCII 64MiB境界とは入力と誤りの型が異なる。
- 報告（未検証）: protocol/tests/repository-scope-assessment.test.ts:201 A — 配列map/toJSON hooksを実行せず正常受理し、600件目のaccessor・secret風description・.env.local pathを拒否、getter無実行も確認。部分処理や呼び出しの安全性を検出。
- 報告（未検証）: protocol/tests/repository-scope-assessment.test.ts:220 A — 受理path src/app/(auth)/page.tsx、src/app/projects/[projectId]/page.tsx、src/app/@modal/page.tsx、. をpath parserとMap parserで検査。拒否pathは [local path omitted] folder/file.ts。protocol/tests/task-contract-schema.test.ts:18-23に類似pathがあるが異なる契約入口であり、両境界と全結果の完全な代替とは認定しない。
- 報告（未検証）: 全分類は静的に確認した公開境界と、検索で見つかった代替との比較に基づく。複数assertionを含むケースは一部の重複があっても固有に重要な検出が残る場合Aとした。各assert.throwsの多くはerror型・原因を限定せず、別の例外でも通過し得る。B/E/F/Dを選ぶ根拠は確認できず、分類上の0はCI成功の証明ではない。
- 報告（未検証）: baseline 81074ac10f0502472cc7f7ffb7597814b71e4a0d は依頼側提示値。開始時の提供git statusは同じ短縮commit 81074acを示すが、現在のHEADや差分を独立確認する手段は使っていない。後続変更の証拠は閲覧範囲では見つかっていない。

## Follow-up

- なし
