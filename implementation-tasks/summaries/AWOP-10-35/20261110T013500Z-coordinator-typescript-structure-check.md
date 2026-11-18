# TypeScript構造の再確認

- 現在のTypeScript／TSXを構文木で確認し、Control Plane 1,205、Runner 361、Web 173、Protocol 58ファイルに自作のclass宣言・class式がないことを確認した。対象は通常のファイル探索に含まれるファイルであり、Swiftなど他言語は含めていない。
- 変更済みの製品Source（Control Plane／Webの `src`、Runnerの `src`・`native`・`packaging`・`distribution`、ProtocolのTest以外）には、再export宣言だけで構成されたファイルは見つからなかった。
- Control Planeには独自Errorの生成・分類処理が残っているため、この確認だけでリファクタリング完了とはしない。
