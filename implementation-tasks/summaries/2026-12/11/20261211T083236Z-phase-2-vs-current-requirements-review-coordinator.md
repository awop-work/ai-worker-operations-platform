# 第2リリース要件と現行要件（01〜14章）の矛盾・未決事項レビュー

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-11T08:32:36Z

## 実行結果

[第2リリースの要件](../../../../requirements/17-second-release.md)と[検討ドラフト](../../../../archive/requirements/requirements-phase-2-draft.md)を、01〜14章と[Coordinator／Worker構成](../../../../requirements/coordinator-worker-architecture.md)に照らして読み取り専用でレビューした。ファイルの編集は行っていない。`requirements-draft-review.md` は利用者の指示により対象外とした。

方式を決めないと旧章の更新だけでは解消しない矛盾は次のとおり。

- サーバー側のGitHub利用（GitHub App、連携時の管理権限確認、非公開ファイル本文の返却）が、01 §3の対象外、02 §4.2のToken破棄、04 §7.7の「Control ServerはGitHubの認証情報を保持しない」、09 §15.3、12のPrivate Repositoryに関する記述と衝突する。
- Linux devコンテナ版RunnerがB-06（Apple Silicon上のmacOS 26.xのみ）、05 §8.1・§8.7、11章、12 §20.1と衝突する。Linux配布物の検証、認証情報の保存、自動起動、実行制限が未定義。
- Mac版の通知による更新が、C-06と13・11・05章の「自動Updateを含めない」と衝突する。
- CLIでの未割当Taskの引受けが、06 §9.1とAC-03・AC-06と衝突する。
- 初期解析の自動予約と再解析ボタンが、08 §13.7、AC-09、10章、09 §14.3と衝突する。
- 構成マップの更新完了を待たずにDONEとする扱いが、04 §7.9と08 §13.5と衝突する。DONE後のMap Change Approvalの扱いが未定義。
- 「AWOPに報告」がProject分離（02 §4.5、A-11）の例外になる。
- 承認依頼コメントの通知が、09 §14.2の「通知を扱わない」と衝突する。

未決事項として、改善提案の手戻りの定義と不合格理由の保存、優先度と先着順（FIFO）・再開優先の関係、通知の保存と配信、Markdown下書きのデータ、GitHub Appへの移行と権限の失効、マップの版の単位と本文の取得方式、専門性の選択主体と記録、負荷の数値目標を挙げた。文書構成上は、15章が検討ドラフトを根拠に参照していること、受け入れシナリオと決定事項の更新が欠けていること、公開条件が散在していることを指摘した。

## 検証

3つの読み取り専用サブエージェントが章を分担して照合した。主要な指摘は、Coordinatorが原文の該当行で確認した。

## Follow-up

利用者が方式を決める論点（サーバー側のGitHub利用、devコンテナの実行制限、更新方式、優先度とFIFO、手戻りの定義など）を確定してから、01〜14章の形式への再編と旧章の更新に進む。
