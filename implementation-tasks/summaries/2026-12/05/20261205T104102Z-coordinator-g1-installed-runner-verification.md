# G1 署名済みRust Runnerの稼働確認

- Worker: coordinator
- Attempt: 手元の配布版と稼働状態の再確認
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-05T10:41:02Z

## 実行結果

このMacにインストールされているRunnerは0.2.1のRust版。通常のCLIは稼働中かつ接続中と返し、ローカル登録先はStagingだった。新規Taskの受領、実行、結果の保存までは確認していない。

## 検証

- LaunchAgentが実行中であることを確認した。システム標準バイナリを対照にし、制限外で稼働用AppとApplications内のAppを `codesign --verify --deep --strict` で検証した。両方とも成功した。
- 2つのAppと保管中の同じ版の配布Appで、Runner HostとRustランタイムのSHA-256がそれぞれ一致した。保管中DMGの同梱チェックサムも一致した。
- 通常の `awop-runner runtime-status` が `running`、接続あり、会話利用不可、復旧待ちの表示なしを返した。登録情報にはStagingとの一致だけを照合した。

## Findings

制限内の署名検証はシステム標準バイナリでも同じ結果になったため、制限外での検証結果を採用した。今回はBundleの署名とローカル接続状態を確かめた。現行ソースの修正を含む新しい配布物と、Stagingでの通常Taskの一連の実行は残る。

## 変更Path

Runner本体、登録状態、配布ファイルに変更なし。
