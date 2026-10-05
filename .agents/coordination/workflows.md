# 共通Workflowの入口

共通Skillの正本は仕様Repositoryの `.agents/skills/` に置く。この表のリンクはこのファイルからの相対Pathであり、Workerの実行先CWDからのPathではない。別Git rootで自動探索されることを前提にせず、Hostが示すこの入口から該当するSkillだけを読む。

| 依頼／作業 | 読むもの |
| --- | --- |
| 利用者依頼・調査結果から正式Ticketを作成し、依頼済みの実装へ引き継ぐ | [awop-ticket-create](../skills/awop-ticket-create/SKILL.md) |
| 正式Ticketの分解、Group実装、統合・PR準備を調整する | [awop-ticket-delivery](../skills/awop-ticket-delivery/SKILL.md) |
| CoordinatorがDispatch前などの狭いsemantic judgmentをJevへ委譲する | [awop-jev-decision-support](../skills/awop-jev-decision-support/SKILL.md) |
| PRを要件・Ticket・実装・CIと照合してレビューする | [awop-pr-review](../skills/awop-pr-review/SKILL.md) |
| PRレビュー指摘を検証し、必要な修正を進める | [awop-pr-review-correction](../skills/awop-pr-review-correction/SKILL.md) |
| テスト追加の要否、適切なテスト層・ケース、実行する検証範囲を変更リスクから判断する | [choose-effective-tests](../skills/choose-effective-tests/SKILL.md) |
| コードを実装・改修・レビューし、変更箇所の構成や読みやすさを判断する | [readable-maintainable-code](../skills/readable-maintainable-code/SKILL.md) |
| 条件分岐・状態遷移・Decision軸・互換入力が複雑で、暗黙State Machine、nested ternary、Boolean soup、Knowledge Duplication等を監査・改善する | [decision-state-maintainability](../skills/decision-state-maintainability/SKILL.md) |
| TypeScriptの型・外部入力・状態・Import／Compile境界、Frontend Coding Rules、module／layer Architectureを実装／レビューする | [awop-typescript](../skills/awop-typescript/SKILL.md) |
| Rust backendのHandler／Use Case／Domain／Repository、module／crate Architecture、validation、authorization、transaction、async境界を実装／レビューする | [awop-rust](../skills/awop-rust/SKILL.md) |
| Next.jsのRouting・Server／Client・Action／Handler・Cache・設定を変更する | [awop-nextjs](../skills/awop-nextjs/SKILL.md) |
| ReactのComponent・State・Effect・操作・Accessibilityを実装／レビューする | [awop-react-quality](../skills/awop-react-quality/SKILL.md) |

通常の割当実装は[Worker Role](worker.md)と実行先 `AGENTS.md` に従い、上表から変更内容に該当するSkillを使う。品質評価の明示依頼は不要である。小さな修正をTicket分解や7観点全体の評価へ拡張しない。文章だけの修正にはCoding Skillを使わない。製品UI等の業務固有手順は所有Repository内のSkillを併用する。

RoleとScopeはSkillを読んでも変わらない。WorkerがDelivery／Correctionを参照しても、Coordinator専用のDispatch・Ticket更新・受入・Remote操作を引き取らない。
