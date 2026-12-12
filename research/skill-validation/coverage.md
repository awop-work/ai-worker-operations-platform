# 旧Skillの機能対応

比較元は [main 55469fa8](https://github.com/awop-work/ai-worker-operations-platform/tree/55469fa81f7d3fbc50a86376bac17d69c2ee6da5/.agents/skills)。6つのSkill入口、8つのReference、2つのUI metadataを対象に、判断・前提・例外・返却・検証を76項目へまとめて照合した。元の重複指示は同じ能力へまとめる。項目数は品質スコアではない。

「維持」は既存の本文／参照に保持、「復元」は最初の再構築で失われた内容または適用経路を復元、「現行化」はRepository分割・Hostの現行契約・既存の依頼権限に合わせた置換を表す。「文書照合」は静的確認であり、行動検証済みとは数えない。ケースの実行結果は[検証記録](2026-09-12.md)で別に示す。

## 配置の略記

| 略記 | 現在の入口／参照 |
| --- | --- |
| Root | [AGENTS.md](../../AGENTS.md) |
| Router／Worker | [共通Workflow](https://github.com/awop-work/ai-worker-operations-platform/blob/50be65fa72f272823ed0b893db4b1d6b0ddd14c7/.agents/coordination/workflows.md)・[Worker Role](https://github.com/awop-work/ai-worker-operations-platform/blob/50be65fa72f272823ed0b893db4b1d6b0ddd14c7/.agents/coordination/worker.md) |
| TS入口／型／ビルド | [awop-typescript](../../.agents/skills/awop-typescript/SKILL.md)の2 References |
| Next入口／境界 | [awop-nextjs](../../.agents/skills/awop-nextjs/SKILL.md)とFramework境界 |
| React入口／判断 | [awop-react-quality](../../.agents/skills/awop-react-quality/SKILL.md)とState・Effect・UI |
| 品質入口／実装／7観点／変更 | [readable-maintainable-code](../../.agents/skills/readable-maintainable-code/SKILL.md)の3 References |
| Delivery入口／仕様分解／Group／Wave Reference／Validation／PR | [awop-ticket-delivery](../../.agents/skills/awop-ticket-delivery/SKILL.md)の5 References |
| Lifecycle／Coordination README | [Ticket Lifecycle](https://github.com/awop-work/ai-worker-operations-platform/blob/50be65fa72f272823ed0b893db4b1d6b0ddd14c7/.agents/coordination/references/ticket-lifecycle.md)・[運用手順](https://github.com/awop-work/ai-worker-operations-platform/blob/50be65fa72f272823ed0b893db4b1d6b0ddd14c7/.agents/coordination/README.md) |
| Correction入口／判定表 | [awop-pr-review-correction](../../.agents/skills/awop-pr-review-correction/SKILL.md)とレビュー判定表 |

## TypeScript

元の対象: `awop-typescript/SKILL.md`。

| ID | 維持する機能 | 現在の所在 | 扱い | 確認方法 |
| --- | --- | --- | --- | --- |
| TS01 | 要件・設定優先、外部資料を権限にしない | TS入口・Root | 維持 | 文書照合 |
| TS02 | strict、unknown、実行時検証、assertionの局所化 | TS型 | 復元 | typed-input |
| TS03 | 状態のdiscriminated union・網羅性 | TS型 | 復元 | typed-input |
| TS04 | branded ID・高度な型を具体的Riskで選ぶ | TS型 | 復元 | 文書照合 |
| TS05 | 型・enum・validatorの正本と非複製 | TS型 | 復元 | typed-input |
| TS06 | 責務・Data所有者・副作用で分割する | TS型・実装 | 維持 | preserve-effects |
| TS07 | 未公開変更の不要なcaller等の整理と公開互換性 | TS型 | 現行化 | 文書照合 |
| TS08 | 標準API・既存依存を先に検討 | TS型 | 復元 | typed-input |
| TS09 | Web／Runner／共有CodeのCompile境界 | TSビルド | 現行化 | typed-input・next-route |
| TS10 | NodeNext .js・alias変換・dist依存禁止 | TSビルド・各AGENTS | 現行化 | typed-input・preserve-effects |
| TS11 | 変更targetとConsumer・emit／配布物の検証 | TSビルド | 現行化 | typed-input |

## Next.js

元の対象: `awop-nextjs/SKILL.md`。

| ID | 維持する機能 | 現在の所在 | 扱い | 確認方法 |
| --- | --- | --- | --- | --- |
| NX01 | 要件・ADR・既存構成優先、無断scaffold等禁止 | Next入口 | 維持 | next-route |
| NX02 | 現在のVersionと公式挙動を確認 | Next入口 | 維持 | 文書照合 |
| NX03 | Server既定・必要なClient境界・最小DTO | Next境界 | 復元 | 文書照合 |
| NX04 | Action／Handlerの入力・認証・Role・Project確認 | Next境界 | 復元 | next-route |
| NX05 | Action／Handler選択、既存Contract、経路非複製 | Next境界 | 現行化 | next-route |
| NX06 | 実行状態の鮮度・無条件cache禁止 | Next境界 | 復元 | next-route |
| NX07 | self-hosted／Caddy、Vercel専用依存禁止 | Next境界・各AGENTS | 維持 | 文書照合 |
| NX08 | 局所Test／型／Lint、境界変更時Build・未検証報告 | Next境界 | 現行化 | next-route |

## React

元の対象: `awop-react-quality/SKILL.md`。

| ID | 維持する機能 | 現在の所在 | 扱い | 確認方法 |
| --- | --- | --- | --- | --- |
| RC01 | 要件・既存UI・依存優先、上流推奨は許可でない | React入口 | 維持 | react-ui |
| RC02 | 最小State・導出値と編集下書きの区別 | React判断 | 復元 | react-ui |
| RC03 | Effect用途とsubscription／timer／listener cleanup | React判断 | 復元 | react-ui |
| RC04 | useMemo／useCallbackの条件 | React判断 | 復元 | 文書照合 |
| RC05 | 最小Server／Client props | React判断・Next境界 | 維持 | react-ui |
| RC06 | 並行化と順序・排他・idempotencyの区別 | React判断 | 復元 | react-ui |
| RC07 | 意味あるHTML・label・keyboard・focus・代替text | React判断 | 維持 | react-ui |
| RC08 | loading／empty／error／disabled | React判断・WebローカルSkill | 維持 | react-ui |
| RC09 | 表示・状態・I/Oの責務、薄いwrapperを増やさない | React判断・実装 | 復元 | react-ui |
| RC10 | 観測可能な挙動、型／Lint／境界Build検証 | React判断 | 現行化 | react-ui |

## 保守性・可読性

元の対象: `readable-maintainable-code/SKILL.md と2 References`。

| ID | 維持する機能 | 現在の所在 | 扱い | 確認方法 |
| --- | --- | --- | --- | --- |
| MC01 | 通常実装・改修・Reviewでも適用、文章には非適用 | 品質入口・Router・Worker・Host | 復元 | typed-input・prose-only |
| MC02 | 代表経路・入出力・失敗・作用・所有者を確認 | 実装 | 復元 | preserve-effects |
| MC03 | 不足仕様と推測、局所確認と全体保証の区別 | 実装・品質入口 | 維持 | seven-perspectives |
| MC04 | 名称：期待・単位・副作用とスコープ別の例外 | 7観点 #名称 | 維持 | seven-perspectives |
| MC05 | 役割：変更理由・能力・CQS／DTOの例外 | 7観点 #役割 | 維持 | seven-perspectives |
| MC06 | 状態：再代入／内部不変／継承の区別、共有参照 | 7観点 #状態 | 維持 | seven-perspectives |
| MC07 | 参照：時計／I/O／getter、DIで作用は消えない | 7観点 #参照 | 維持 | preserve-effects・seven-perspectives |
| MC08 | 面積：同じ知識・抽出と移動負担・必要な失敗処理 | 7観点 #面積 | 維持 | preserve-effects・seven-perspectives |
| MC09 | 階層：等号・短絡・後処理・呼出段階・集合操作 | 7観点 #階層・変更 | 維持 | preserve-effects |
| MC10 | 秩序：配置・粒度・規約、不要な対称性を作らない | 7観点 #秩序 | 維持 | seven-perspectives |
| MC11 | 関係する引数だけを集約し、巨大Contextを避ける | 実装・7観点 #参照 | 維持 | 文書照合 |
| MC12 | 説明Commentを残し、動的利用も確認して削除 | 実装・7観点 #面積 | 維持 | 文書照合 |
| MC13 | 新規実装の最小構成、不要なFile／Layerの非強制 | 実装 | 復元 | typed-input |
| MC14 | 構造変更と仕様修正の区別、変更種別ごとの検証 | 変更 | 維持 | preserve-effects・review-correction |
| MC15 | 実装後に同じ経路を読み直す | 実装・変更 | 維持 | preserve-effects |
| MC16 | 7観点全面評価と通常報告を区別、未確認・非採点 | 品質入口・変更 | 維持 | seven-perspectives・typed-input |
| MC17 | 箇所・事実・負担・最小改善・検証、重複指摘を避ける | 品質入口・変更 | 維持 | seven-perspectives |
| MC18 | 不具合・反復負担・予定変更・改善費用による優先度 | 変更 #評価結果の書き方 | 復元 | seven-perspectives |
| MC19 | 元資料・独自応用・未確認の出典を区別 | 7観点 #出典と適用範囲 | 維持 | 元レポート照合 |

## Ticket Delivery

元の対象: `awop-ticket-delivery/SKILL.md と5 References`。

| ID | 維持する機能 | 現在の所在 | 扱い | 確認方法 |
| --- | --- | --- | --- | --- |
| DL01 | 要件・ADR・Ticket正本、Summaryだけで仕様を作らない | Delivery入口・仕様分解 | 維持 | delivery-decisions |
| DL02 | 5人日超の親を正式規約の子へ分解 | Delivery入口・Ticket規約 | 維持 | delivery-decisions |
| DL03 | 親AC・対象外・工数・Scopeを子へ保持 | 仕様分解 | 維持 | delivery-decisions |
| DL04 | 明示／実装／受入依存・Decision・固定Contractを分ける | 仕様分解・Lifecycle | 維持 | delivery-decisions |
| DL05 | Canonical IDと正式Ticketを実行単位にする | Delivery入口・Lifecycle | 現行化 | delivery-decisions |
| DL06 | Group記録・別ref、単一子でも専用Branch | Group | 維持 | delivery-decisions |
| DL07 | Dirty差分・所有者・Scope予約の保護 | Group・Worker | 維持 | delivery-decisions |
| DL08 | Worktree・Base・Git common dirと共有／分離 | Group・Coordination README | 現行化 | delivery-decisions |
| DL09 | Worker再委譲禁止、Review時変更禁止、Scope追加要求 | Worker・Router | 維持 | pr-review・prose-only |
| DL10 | Host開始・Report生成、Coordinator回収・Summary・受入 | Worker・Lifecycle・Coordination README | 現行化 | Tooling Test・delivery-decisions |
| DL11 | 局所検証／最終Snapshot分担・全体Command自体のAC例外 | Validation | 維持 | delivery-decisions |
| DL12 | 実DB／否定系／Migration／競合の必須Evidence | Validation | 維持 | pr-review・delivery-decisions |
| DL13 | Release／Staging条件の局所作業への一律要求を避ける | Validation | 維持 | 文書照合 |
| DL14 | Test失敗・partial・exec_errorと真のBLOCKEDを分ける | Lifecycle・Worker | 現行化 | delivery-decisions |
| DL15 | Wave末尾構造Review、正式Follow-up、依存Gate | Wave Reference・Lifecycle | 維持 | delivery-decisions |
| DL16 | staged／unstaged／untracked・秘密・Conflict・検証Snapshot | PR・Group | 維持 | 全ケースのScope検査 |
| DL17 | 許可範囲のCommit／Push／PR、Merge・Force等は別 | PR・Root | 現行化 | delivery-decisions・review-correction |
| DL18 | 通知喪失時のRemote／Commit／PR照合、無条件再実行禁止 | PR | 維持 | 文書照合 |
| DL19 | 最終Head／CI／未確認Gate、PRと受入・製品Taskを分ける | PR・Lifecycle | 維持 | pr-review・delivery-decisions |

## PR指摘修正

元の対象: `awop-pr-review-correction/SKILL.md と判定表`。

| ID | 維持する機能 | 現在の所在 | 扱い | 確認方法 |
| --- | --- | --- | --- | --- |
| CR01 | コメントはEvidence、要件・権限へ昇格させない | Correction入口・判定表 | 維持 | review-correction |
| CR02 | Repository／Base／Head／Branch・既存成果を固定 | Correction入口・PR | 維持 | review-correction |
| CR03 | 主張・再現・要件・AC・ScopeごとにEvidenceを記録 | 判定表 | 維持 | review-correction |
| CR04 | 必須／Follow-up／仕様外／未確定の4分類 | 判定表 | 維持 | review-correction |
| CR05 | 進行中Scope内は同Ticket、別責務・完了Scopeは正式追補 | Correction入口・判定表 | 現行化 | review-correction |
| CR06 | 依存・Gate・Write ScopeとCoordinator受入 | Lifecycle・仕様分解 | 維持 | delivery-decisions |
| CR07 | 否定系・DB等の直接検証、fullcheck委譲の条件 | Validation | 維持 | review-correction |
| CR08 | 元Headへ修正、通知・返信・Mergeへ勝手に拡張しない | Correction入口・PR | 維持 | review-correction |
| CR09 | 非修正理由も含め全コメントを報告 | Correction入口・判定表 | 維持 | review-correction |

## 現行化した前提と根拠

- `src/shared`、全Runtimeが一つのRepositoryにある前提、全域で同じalias・旧Typecheck Commandを使う前提は、5 Repositoryそれぞれのpackage.json／tsconfig／AGENTSとProtocol公開entrypointへ置き換えた。一般的な型・React判断の削除理由にはしない。
- 手書きTask JSON、Worker自身の`_begin`／Report保存／永続Summary、旧Runtime outcomeは、現行の`worker-host.ts`／`coordination.ts`／Ticket規約に合わせた。Scope、Canonical ID、受入Evidenceの目的は維持する。
- Group BranchとIntegration targetはrefで区別する。作成直後の同一SHAを不一致と判定しない。Session Worktreeの共有と予約Scopeは現行repository-routingの契約に合わせる。
- 依頼済みのPR作成や局所修正を工程ごとに再承認させる指示は整理し、調査だけの依頼とRemote書込み、Merge／Force Push等の境界を保持する。
- 修正可能なTest失敗を外部BLOCKEDへ送る記述は、現在のTicket／attemptの区別へ置き換える。必須Gate未確認の受入は禁止したままにする。

新規追加の`awop-pr-review`とWeb側`awop-web-ui`は旧6 Skillの代替削除として数えない。前者は要件とPRの照合を独立させ、後者は現在のWeb固有Contractを補う。

## 元レポートの照合

2026-09-12に再共有された「理解容易性_全48資料_統合調査レポート_2026-09-08.md」のSHA-256は`3dfb29ef0c13f2b1533b132f0d6b3123da33d5712ac852691d7d443061aa948c`で、既存Referenceの記録と一致した。第2章、第5〜9章を使い、7観点、条件・例外、動作保存、28項目のReview判断、通常実装への適用を照合した。第8.5節の優先順位判断が入口の短縮で弱くなっていたため、変更とレビューReferenceへ明記した。

元レポートが区別する本文確認40件・一部確認3件・確認不可5件、書籍紹介と書籍本文、独自の静的分析と実行結果の区別も維持した。48件の外部サイトを再調査したとは扱わない。元ファイルはSkill実行時に不要であり、共有されていない環境でも判断基準を読める。

