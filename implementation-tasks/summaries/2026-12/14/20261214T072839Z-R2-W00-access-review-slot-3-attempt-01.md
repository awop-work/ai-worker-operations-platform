# R2-W00-access-review 実行Summary

- Task: R2-W00-access-review
- Worker: slot-3
- Attempt: d50c225b-d37e-4578-b2c3-5973e4c6b51e
- Outcome: completed
- Execution Repository: project-access
- Updated At: 2026-12-14T07:28:39.460Z

## 実行結果

読み取り専用レビューを完了。旧形式のリポジトリ識別子で重複登録を見逃す条件を1件確認した。Runnerの所有者照合と置き換え対象の選択には、現行差分に起因する不具合を確認しなかった。

## 変更Path

- なし

## 検証

- git diff --no-ext-diff --no-textconv HEAD -- src: 変更済み5ファイルの差分を確認した。
- git --no-optional-locks ls-files --others --exclude-standard -- src Cargo.toml Cargo.lock README.md rust-toolchain.toml: 新規ファイル src/bindings/registration.rs を確認し、全文をレビューした。
- rg -n --heading / nl -ba -w1: 指定された親子チケット、要件、設計、Rustライブラリ、Control Planeの利用経路を静的に照合した。ビルド、テスト、DB操作、外部接続は実施していない。

## Findings

- 報告（未検証）: [P2] src/repositories.rs:41-44、92-99、117-124。GitHub数値IDのない旧登録では、識別子を再正規化できないと別リポジトリとして扱う。awop-control-plane/crates/awop-control-plane/src/browser_project_create.rs:156-172、186-213 は github.com:443/owner/repo を 443/owner/repo に変換して保存できる。この旧登録を渡しても src/github_identity.rs:118-127 は3区画の識別子を拒否するため、同じ対象の [URL omitted] から得た owner/repo と一致しない。旧登録が有効でも所有権の競合を検出できず、保存時の一意制約も異なる文字列を比較する。requirements/02-project-access.md:42-46、AC-23の重複登録禁止と移動条件に抵触する。該当する旧データの実在は未確認。
- 報告（未検証）: 確認済み。src/authorization.rs:46-72、130-139 と src/github_identity.rs:10-36 は本人の数値ID、Appと本人の対象ID・所有者・正規名、要求URLを照合する。個人の共同作業者を許可し、組織には対象の管理権限、既存ProjectにはPROJECT_ADMINを要求する。src/repositories.rs:19-44 は一致する登録について未解決の6条件と監査済み解除を確認する。異なるIDと正規名のForkは独立して扱う。
- 報告（未検証）: 確認済み。src/bindings/registration.rs:41-85 は所有者ごとにAVAILABLE、PAUSED、OFFLINEの名前を比較し、改名では版を確認する。置き換えだけが指定した有効な旧IDを返す。失効後の再送や他人のIDは拒否する。src/bindings/repository.rs:440-464 は所有者をロックして対象IDの有効な連携だけを失効させる。再送時に失効済みの連携を再更新せず、新IDへ権限をコピーする処理もない。
- 報告（未検証）: 確認済み。src/authorization.rs:175-203、awop-control-plane/crates/awop-control-plane/src/runner_task_receipt.rs:109-153、runner_repository_setup.rs:143-185 の通常受領・実行許可経路にGitHub管理権限の追加はない。今回の認可判定に認証情報を保存・出力する処理もない。
- 報告（未検証）: 後続確認。ブラウザからの連携認可と解析予約の接続、旧識別子の移行、登録と失効の一括確定、端末認証情報・セッションの失効、実DBでの同時登録は今回の静的レビューでは確認できない。implementation-tasks/EXECUTION_ORDER.md:19、102、107 に従い、AWOP-17-02-C4とAWOP-17-06-C3の統合範囲として区別した。

## Follow-up

- 旧形式のGitHub登録について、由来を確認できる場合は正規名または数値IDで照合し、対象を確定できない場合は重複の可能性を解消するまで登録を保留する。443/owner/repo と通常のGitHub URLを組み合わせた回帰確認を追加する。一般の3区画のリポジトリ名を一律にGitHub扱いしないこと。
