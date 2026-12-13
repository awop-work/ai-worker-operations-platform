# 照合レビューで決めた方針を第15章と検討ドラフトに反映

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-11T09:55:34Z

## 実行結果

[方針決定の記録](./20261211T094637Z-phase-2-requirements-policy-decisions-coordinator.md)にある5つの論点を、利用者の依頼に従って[第2リリースの要件](../../../../requirements/17-second-release.md)と[検討ドラフト](../../../../archive/requirements/requirements-phase-2-draft.md)に反映した。01〜14章はまだ変更していない。

第15章で変えた内容は次のとおり。

- 第2目標と「devコンテナ内のRunner」で、対応環境をApple Silicon Mac上のLinux devコンテナに限った。Windowsは検証後に加える。
- コンテナ内での登録用の認証情報の保存場所と、Task中のAI CLIやリポジトリのコマンドから読めないことを追加した。
- GitHubの認証情報は、ログイン中だけ暗号化して保持する。用途はログイン、連携時の権限確認、非公開ファイル本文の表示に限る。
- AWOPのGitHub Appは、Organizationの権限とリポジトリのAdministration権限を要求しない。導入を制限しているOrganizationでは、オーナーが導入するまで連携できない。
- 非公開ファイルの本文は、閲覧者本人の認証情報でControl Serverが取得する。
- ファイル改名時のMap Change Approvalを廃止した。
- 「AWOPに報告」は、利用者のProjectのチケットを収集して管理側の画面にお問い合わせとして表示する方式に改めた。
- SEC-04として、devコンテナ版Runnerの配布物の確認を追加した。

検討ドラフトは同じ内容に合わせた。あわせて、OAuth Appを使わない理由とGitHub Appの導入条件を公式文書の出典付きで記録し、Map Change Approvalの廃止に伴う確認例を書き換えた。「未決事項」の節も新しく設け、照合で見つかった未決事項を分野ごとにまとめた。

## 変更Path

- `requirements/15-second-release.md`
- `requirements-phase-2-draft.md`
- `implementation-tasks/summaries/2026-12/11/20261211T095534Z-phase-2-requirements-review-reflection-coordinator.md`

## 検証

- 2ファイルの相対リンクを検査し、349件すべてでリンク先のファイルと見出しが存在することを確認した。見出しのHTMLコメントは除いて照合した。
- 2ファイルとも行末の空白はない。両ファイルともGitの管理外なので、`git diff --check` の対象にならない。
- 決定と食い違う表現が残っていないかを、関連する語で検索して確認した。対象語は Map Change Approval、Windows、AWOP側のProject、担当者への判断、報告元である。

## Findings

- 仮置き：次の2点は第15章に記載したまま、見直しの対象とする。利用者の指示により、検討ドラフトの「未決事項」の末尾にも載せた。
  - 報告後に顧客へ返す内容。「受付済み」だけとし、返答の機能は設けていない。
  - AWOPのGitHub Appが要求しない権限（Organizationの権限とリポジトリのAdministration権限）。「Organization全体の管理権限は不要」を成り立たせるための条件として追加した。
- 未反映：前回の照合で挙がった次の指摘は、今回は扱っていない。
  - ドラフトにだけある決定を第15章へ移すかどうか。
  - 第15章がドラフト・Ticket・開発文書を根拠として参照している箇所の整理。
  - 01〜14章の更新。

## Follow-up

- 01〜14章への反映を進める。対象は今回の決定、15章の記述に旧章を合わせる箇所、既存の不整合である。
- ドラフトにだけある決定を第15章へ移すか、利用者と決める。
