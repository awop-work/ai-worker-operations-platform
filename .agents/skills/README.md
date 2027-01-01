# 共通Workflowの入口

共通Skillの正本は仕様Repositoryの `.agents/skills/` に置く。別のGitルートで自動探索されるとは限らない。同名のSkillがある場合も、以下のリンクをこのファイルからの相対パスでたどる。

依頼の中心となる作業から選び、追加の判断が必要なときだけ他のSkillを併用する。複数の手順が同じ根拠を求める場合は、対象の版と範囲が一致すれば確認結果を共有する。

| 依頼／作業 | 読むもの |
| --- | --- |
| 要件案の曖昧さ・不足・検証可能性、現行要件や関連資料との矛盾を調べる | [requirements-review](requirements-review/SKILL.md) |
| 原因が分からない不具合、回帰、テスト失敗の発生経路を切り分ける | [root-cause-analysis](root-cause-analysis/SKILL.md) |
| 利用者依頼・調査結果から正式Ticketを作成し、依頼済みの実装へ引き継ぐ | [awop-ticket-create](awop-ticket-create/SKILL.md) |
| 正式Ticketの分解、Group実装、統合・PR準備を調整する | [awop-ticket-delivery](awop-ticket-delivery/SKILL.md) |
| PRを要件・Ticket・実装・CIと照合してレビューする | [awop-pr-review](awop-pr-review/SKILL.md) |
| PRレビュー指摘を検証し、必要な修正を進める | [awop-pr-review-correction](awop-pr-review-correction/SKILL.md) |
| テスト追加の要否、適切なテスト層・ケース、実行する検証範囲を変更リスクから判断する | [choose-effective-tests](choose-effective-tests/SKILL.md) |
| CI長時間化、重い回帰試験・CI設定の変更、検証コストの増加を防ぐ | [awop-ci-efficiency](awop-ci-efficiency/SKILL.md) |
| コードを実装・改修・レビューし、変更箇所の構成や読みやすさを判断する | [readable-maintainable-code](readable-maintainable-code/SKILL.md) |
| 分岐の散在、暗黙の状態遷移、互換入力などで判断が複雑になった実装を調べる | [decision-state-maintainability](decision-state-maintainability/SKILL.md) |
| TypeScriptの型・外部入力・状態・Import／Compile境界、Frontend Coding Rules、module／layer Architectureを実装／レビューする | [awop-typescript](awop-typescript/SKILL.md) |
| Rust backendのHandler／Use Case／Domain／Repository、module／crate Architecture、validation、authorization、transaction、async境界を実装／レビューする。所有権・借用の診断や他言語からRustへの移植を行う | [awop-rust](awop-rust/SKILL.md) |
| Next.jsのRouting・Server／Client・Action／Handler・Cache・設定を変更する | [awop-nextjs](awop-nextjs/SKILL.md) |
| ReactのComponent・State・Effect・操作・Accessibilityを実装／レビューする | [awop-react-quality](awop-react-quality/SKILL.md) |
| UIの視覚設計や操作性、アクセシビリティを検討する。既存デザインを優先する | [ui-ux-pro-max](ui-ux-pro-max/SKILL.md) |
| 製品へのTypeSafeの組み込みや、Jevを使った判断の設計を検討する | [typesafe-ai](typesafe-ai/SKILL.md) |

通常の実装では、実行先の `AGENTS.md` と割当範囲に従い、変更箇所の読みやすさと必要な検証を判断する。小さな修正をTicket分解や7観点全体の評価に広げない。文章だけの修正に実装用Skillは不要。製品UIなど業務固有の手順は所有RepositoryのSkillも参照する。

要件のレビューだけでTicketを作成せず、調査だけで修正を始めない。開発基盤がJevを使うこと自体は `typesafe-ai` の適用理由にならない。Skillの参照で依頼範囲や権限は変わらず、Ticket更新、受入、外部接続・送信は許可された範囲に限る。
