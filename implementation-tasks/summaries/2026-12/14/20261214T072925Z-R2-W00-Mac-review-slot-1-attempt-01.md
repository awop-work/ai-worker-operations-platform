# R2-W00-Mac-review 実行Summary

- Task: R2-W00-Mac-review
- Worker: slot-1
- Attempt: a6063ba4-f31c-438f-ad25-8207f25d3514
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-14T07:29:25.283Z

## 実行結果

現行差分8ファイルを静的レビューし、初回起動前の確認、承認情報の信頼性、検証対象の同一性、再試行に関する4件を確認しました。AWOP-17-07-C1の受け入れには修正が必要です。リポジトリ変更、外部接続、ビルド、テスト実行は行っていません。

## 変更Path

- なし

## 検証

- git --no-optional-locks diff --no-ext-diff --no-textconv HEAD -- <指定されたrunnerの読み取り範囲>: 8ファイルの差分を確認。846行追加、81行削除。
- git ls-files --others --exclude-standard -- <指定されたrunnerの読み取り範囲>: 未追跡ファイルなし。
- 対象Ticket・要件・設計、配布手順、Rust実装、合成試験、CIの静的照合: SEC-02、AC-30、AC-36、B-06と照合。実機・署名・公証・Finder操作は未実施。

## Findings

- 報告（未検証）: [P1] 通常のFinder起動手順にも事前検証を必須として案内する — docs/dev/runner-distribution.md:50-54、crates/awop-runner/src/installation/install.rs:338-345。新しい手順は外部検証後に承認ファイルを生成しますが、README.md:116では従来どおりDMGからコピーして直接開くよう案内しています。この経路では配布元や承認済みSHA-256を照合する前にHostが起動し、その後の導入は承認ファイルがないため失敗します。requirements/10-deployment-and-quality.md:170のSEC-02とrequirements/12-acceptance-scenarios.md:494のAC-36を満たすよう、既存の導入入口からも起動前の検証へ誘導してください。
- 報告（未検証）: [P1] 承認情報の真正性と対象DMGとの対応を確認する — crates/awop-runner/src/installation/install.rs:117-160。承認ファイルは所有者と権限を確認しますが、期待するTeam ID、DMG・Host・Nodeのハッシュをすべて同じローカルファイルから取得します。verify.rs:71-100はURLと各値の形式を確認し、install.rs:89-102は別デバイスかつ読み取り専用であることだけを確認します。同一アカウントの別プロセスが承認情報と候補を一緒に差し替えた場合、公式ページで承認された組み合わせかを判別できません。署名・公証の検査自体は残りますが、承認済み成果物だけを受け入れるというC1:38の保証が成立しません。配布元で認証された承認情報に版・Team ID・成果物のハッシュを結び付け、対象ボリュームの由来も照合してください。docs/dev/runner-distribution.md:174では同一ユーザーによる差し替えを防げない前提を明記しています。
- 報告（未検証）: [P2] preflight-dmgでハッシュを確認した原本とマウント対象を固定する — xtask/src/dmg.rs:228-266。チェックサム確認、hdiutilによる検証・マウント、取り出し後の再確認が、それぞれ同じパスを開き直します。確認後にファイルが置き換わり、取り出し後の再確認までに元へ戻った場合、両端のハッシュは一致しても署名・公証を確認した内容が異なる可能性があります。SEC-02の整合性確認を同一成果物に対して行うため、専用領域に確保したコピーをハッシュ確認から取り出しまで使用してください。現行の合成試験は取り出し時に変更が残る場合だけを検出します。
- 報告（未検証）: [P2] 初回コピー後に中断した場合の再検証手順を用意する — docs/dev/runner-distribution.md:63-74、108-110、161-172。Finderコピー後、初回設定完了前に中断すると承認ファイルは削除され、Applicationsのコピーは残ります。再実行時は既存のコピーがあるだけで終了するため、正規品でも同じ導入先で再開できません。既存コピーを上書きせず、再取得した承認値と原本で同一性を再検証できる手順を追加してください。
- 報告（未検証）: 確認済みの保護処理として、crates/awop-runner-release/src/sign.rs:494-558は導入時のNode実行を避け、Team ID、署名、Gatekeeperの公証判定を確認します。installation/install.rs:290-311とinstallation/update.rs:151-159は配置後に再検証し、検証失敗時には新しいcurrentを選択しません。更新側の合成試験は旧版リンクと永続状態の保持を確認しています。
- 報告（未検証）: 検証上の不足として、installation/install.rs:480-567の合成試験はマウント確認を代替し、xtask/src/dmg.rs:508-518は署名検証を代替しています。承認情報と候補の同時差し替え、通常のFinder手順から承認情報を引き渡す経路、中断後の再試行を一連で確認する証拠はありません。.github/workflows/ci.yml:96はRustのworkspace試験を実行しますが、今回のレビューでは実行していません。
- 報告（未検証）: 既存のscripts/runner-release.sh:83-99はverify-dmgを使用し、xtask/src/main.rs:74-78では承認情報なしの従来経路へ進みます。これはリリース担当者向けのNode実行を含む検証として区別されており、preflight-dmgの成功証拠には使えません。正式な配布物の実機検証、範囲外のNative起動処理、Web側のTeam ID掲載、後続C2の更新操作と実行中判定は未確認です。

## Follow-up

- 承認情報と成果物の対応、Finderからの起動前確認、コピー後の中断・再試行を対象とする合成試験を追加し、通常経路の実機確認とは分けて結果を記録してください。
- README.mdの導入案内はC1のWrite Scope外のため、既存案内の修正範囲とWeb側の正式配布入口への反映をCoordinatorが確認してください。
