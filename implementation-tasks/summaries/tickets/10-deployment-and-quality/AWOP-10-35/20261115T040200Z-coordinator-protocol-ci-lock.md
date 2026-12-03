# Protocol CIの依存固定

- ProtocolのTypeScript依存にlockfileを追加し、CIを`npm ci`とRunner内のnpmキャッシュへ変更した。既存のUnit Testと配布内容の確認は維持した。
- オフラインでのクリーンインストール、Protocol Test 262件、型検査、`npm pack --dry-run`、Workflow構文および差分チェックが成功した。
- GitHub Actionsでの所要時間と正式受入はこの確認に含まれない。
