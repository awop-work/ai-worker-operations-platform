# AWOP Agent作業規約

このRepositoryはAWOPの要件・設計・正式Ticketと、プロジェクト固有のSkill・Workflowを所有する。開発Agentの入口はホームの `cd ~ && make awop codex` または `cd ~ && make awop claude` とする。状態確認は `cd ~ && make awop status`、停止は `cd ~ && make awop stop` を使う。アプリケーション・通信契約・業務ライブラリの実装先は[リポジトリ境界](detailed-design/architecture/system-architecture.md#2-物理repository境界)で確認する。

## 判断根拠と読込先

要件・確定済みADR・正式Ticketを根拠とし、Summaryやレビューコメントだけで仕様を変更しない。依頼に必要な範囲を読む。

- 仕様・責務境界の変更: `requirements/`と`detailed-design/architecture/`の該当文書。
- Ticketの分解・依存・受入: [Ticket規約](implementation-tasks/README.md)、対象Ticket、[実行順](implementation-tasks/EXECUTION_ORDER.md)の該当箇所。
- 引継ぎ・retry: 対象Ticketの[Summary](implementation-tasks/summaries/README.md)、前回Reportと現在の差分。
- 実装・PRレビュー・指摘修正・品質改善: [共通Workflow](.agents/skills/README.md)から該当Skillだけを使う。

局所的な文章修正にTicket全体・全Summaryの読込やTicket新設を要求しない。

## 変更と権限

- 現在の差分と所有者を確認し、他者の変更を上書き・削除しない。未Commit差分だけで停止せず、Scope競合を解消する。
- ユーザーが依頼した範囲の調査・編集・安全な局所検証は継続する。「実装してPRを作る」依頼は対象Branchの作成、修正完了後のCommit・Push・PR作成を含む。許可済み工程ごとに確認を取り直さない。
- Mainへの直接変更、Merge、Force Push、公開・本番操作、破壊的削除は実装依頼から推定して許可しない。既存の権限・承認・秘密情報保護を迂回しない。
- Credential、Token、環境変数の秘密値、Raw Log、ローカル絶対PathをCommitや外部向けEvidenceへ含めない。疑わしい値は転載せず項目名と事実だけを報告する。
- 開発用Coordinationを製品のTask／Execution、DB、APIの仕様へ混ぜない。
- 手書きのTooling・Test・評価用FixtureはTypeScript／TSXで実装し、型検査へ含める。[Rust移植の範囲](requirements/10-deployment-and-quality.md#172-実装上の前提)に含まれるRust側のTooling・Test・評価用FixtureはRustで実装し、Rustの型検査へ含める。JavaScriptをSourceとして追加しない。既存NodeNextの`.js` Import指定と`tsc`の生成物は実行時の解決に従う。
- 要件を満たす小さな変更を選ぶ。未公開の内部変更では不要な互換処理を残さず利用側も更新するが、公開Contract・永続Dataの移行条件は守る。

## 検証と完了

Markdown変更は参照・ID・状態・依存・用語の整合と `git diff --check` を確認する。Skill／指示の接続を変更した場合は、変更した文書の参照先と権限・検証条件が保たれていることを確認する。ローカル開発・配布ツールの検証と文書検査は `awop-ops` のルートで行う。検査コマンドは [awop-ops の package.json](https://github.com/awop-work/awop-ops/blob/main/package.json) を参照する。

Runtimeの検証は所有Repositoryで行う。[Validation Ownership](.agents/skills/awop-ticket-delivery/references/validation-ownership.md)に従い、必須のDB・認可・競合検証を残し、成功済みの全体検証を同じSnapshotで繰り返さない。

### PR作成後とマージ後の作業ツリー

- PR作成後は、元の作業ツリーも含めて `git status --short --untracked-files=all` を確認し、担当作業の差分を未ステージ・ステージ済み・未追跡のまま残さない。PRに含めない担当差分で保管が必要なものは、復元先が分かるGit参照などへ退避する。
- マージ後は、元の作業ツリーを取り込み済みの版へ揃え、同じ確認を行う。他者の差分と[作業Summary](implementation-tasks/summaries/README.md)は保全する。退避した変更や作業ツリーを揃えられない理由がある場合は、復元方法または残る差分と理由を報告する。

完了時は変更理由、検証結果、PR／Commit、残る未確認事項を報告する。指示の訂正を受けたら現在の依頼に反映し、恒久ルールへの追加はInstruction保守が依頼範囲にある場合だけ行う。
