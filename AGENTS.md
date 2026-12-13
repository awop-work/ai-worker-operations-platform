# AWOP Agent作業規約

このRepositoryはAWOPの要件・設計・正式Ticket・Skill・Workflowを所有する。実装先は[リポジトリ境界](detailed-design/architecture/system-architecture.md#2-物理repository境界)で確認する。開発Agentはホームで `make awop codex` または `make awop claude` から起動し、`make awop status` で状態確認、`make awop stop` で停止する。

## 判断根拠と読込先

依頼の目的と完了条件を押さえ、要件・確定済みADR・正式Ticketの該当箇所を確認する。現行の動作、決定済みの仕様、検討中の提案を区別し、Summaryやレビューコメントだけで仕様を変更しない。

利用者の指摘も自分の仮説も、判断が変わり得る事実に照らして確かめる。誤りは根拠を示して訂正する。既に決まっていることは聞き直さず、資料を調べても結果を左右する判断が残る場合は、選択肢と影響を示して確認する。

複数ファイルの一致行を直接読むときは `rg -n --heading`、行番号付きでファイルを直接読むときは `nl -ba -w1` を使う。パイプやスクリプトで解析するときは、後続処理が必要とする形式を使う。

- 仕様・責務境界の変更: `requirements/`と`detailed-design/architecture/`の該当文書。
- Ticketの分解・依存・受入: [Ticket規約](implementation-tasks/README.md)、対象Ticket、[実行順](implementation-tasks/EXECUTION_ORDER.md)の該当箇所。
- 引継ぎ・retry: Coordinatorは `project_log_ref` かTicketの保存先から[対象Summary](implementation-tasks/summaries/README.md#記載と確認)を開き、前回Report・現在の差分を照合する。次のWorkerのタスク本文に必要な前提・検証結果・未解決事項を記し、原文の確認が必要なら許可された読み取り範囲内の参照先も渡す。
- 要件レビュー・原因調査・実装・PRレビュー・指摘修正・品質改善には[共通Workflow](.agents/skills/README.md)から該当するSkillだけを使う。

局所的な文章修正にTicket全体・全Summaryの読込やTicket新設を要求しない。

## 変更と権限

- 現在の差分と所有者を確認し、他者の変更を上書き・削除しない。未Commit差分だけで停止せず、Scope競合を解消する。
- 依頼範囲の調査・編集・安全な局所検証を続ける。「実装してPRを作る」依頼は対象Branchの作成と修正完了後のCommit・Push・PR作成を含み、許可済み工程の再確認は不要。
- Mainへの直接変更、Merge、Force Push、公開・本番操作、破壊的削除は実装依頼から推定して許可しない。既存の権限・承認・秘密情報保護を迂回しない。
- Credential、Token、環境変数の秘密値、Raw Log、ローカル絶対PathをCommitや外部向けEvidenceへ含めない。疑わしい値は転載せず項目名と事実だけを報告する。
- 開発用Coordinationを製品のTask／Execution、DB、APIの仕様へ混ぜない。
- 手書きのTooling・Test・評価用FixtureはTypeScript／TSXで実装し、型検査へ含める。[Rust移植の範囲](requirements/10-deployment-and-quality.md#172-実装上の前提)に含まれるRust側のTooling・Test・評価用FixtureはRustで実装し、Rustの型検査へ含める。JavaScriptをSourceとして追加しない。既存NodeNextの`.js` Import指定と`tsc`の生成物は実行時の解決に従う。
- 複数の解決策がある場合は、正しさ、影響範囲、今後の変更負担を比べ、原因を解消できる単純な方法を選ぶ。変更行数やファイル数だけで決めない。未公開の内部変更で不要になった互換処理は利用側と併せて整理し、公開Contract・永続Dataの移行条件は守る。

## 検証と完了

完了前に依頼の目的・受け入れ条件を実際の差分と検証結果に照らす。変更から呼び出し元や利用者に届く結果まで追い、検証に通っても起こり得る具体的な不具合があれば、許可範囲内で確かめる。

Markdown変更は参照・ID・状態・依存・用語の整合と `git diff --check` を確認する。未追跡ファイルは別途確認する。Skillや指示を変更した場合は、参照先と権限・検証条件に加え、想定する依頼で必要な手順を選べるかを確かめる。ローカル開発・配布ツールの検証と文書検査は `awop-ops` のルートで行う。検査コマンドは [awop-ops の package.json](https://github.com/awop-work/awop-ops/blob/main/package.json) を参照する。

Runtimeの検証は所有Repositoryで行う。[Validation Ownership](.agents/skills/awop-ticket-delivery/references/validation-ownership.md)に従い、必須のDB・認可・競合検証を残し、成功済みの全体検証を同じSnapshotで繰り返さない。

### PR作成後とマージ後の作業ツリー

- PR作成後は、元の作業ツリーも含めて `git status --short --untracked-files=all` を確認し、担当作業の差分を未ステージ・ステージ済み・未追跡のまま残さない。PRに含めない担当差分で保管が必要なものは、復元先が分かるGit参照などへ退避する。
- マージ後は、元の作業ツリーを取り込み済みの版へ揃え、同じ確認を行う。他者の差分と[作業Summary](implementation-tasks/summaries/README.md)は保全する。退避した変更や作業ツリーを揃えられない理由がある場合は、復元方法または残る差分と理由を報告する。

完了時は変更理由、検証結果、PR／Commit、残る未確認事項を報告する。指示の訂正を受けたら現在の依頼に反映し、恒久ルールへの追加はInstruction保守が依頼範囲にある場合だけ行う。
