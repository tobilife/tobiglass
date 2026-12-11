//! README 영상: capture.mjs가 찍은 실제 사이트 화면(장면별 mp4)을 이어 붙이고 짧은 설명을 얹는다.
//! 화면은 모두 배포된 사이트를 찍은 것이고, 여기서 그리는 것은 설명 띠와 마지막 카드뿐이다.
//! 쓰임: cargo run --release -- render -o tour.mp4   (scripts/tour/media/에 장면 파일이 있어야 한다)
use std::process::ExitCode;

use fframes::{
    AudioMap, Clip, Color, Duration, EncoderOptions, FFramesContext, FontQuery, Frame,
    MediaDirectory, Overlap, RenderOptions, Scene, Scenes, Svgr, Transform, Video,
    animation::Easing, cli,
};

const WIDTH: usize = 1280;
const HEIGHT: usize = 720;
const FPS: usize = 30;

// 장면 길이: capture.mjs가 찍는 프레임 수 / 30
const HERO_SECONDS: f64 = 90.0 / 30.0;
const LENS_SECONDS: f64 = 150.0 / 30.0;
const COMPONENTS_SECONDS: f64 = 105.0 / 30.0;
const TEMPLATES_SECONDS: f64 = 105.0 / 30.0;
/// 다음 장면이 앞 장면 위로 겹쳐 떠오르는 시간
const FADE: f32 = 0.4;
const OUTRO_SECONDS: f32 = 2.6;

const FONT: &str = "Inter";
const INK: &str = "#0b0d12";
const PAPER: &str = "#f4f6fb";
const MUTED: &str = "#a3acbd";

/// 실제 사이트를 찍은 한 장면과 그 위의 설명 한 줄
#[derive(Debug)]
struct Shot {
    name: &'static str,
    clip: Clip<'static>,
    caption: &'static str,
    first: bool,
}

impl Shot {
    fn new(name: &'static str, file: &'static str, seconds: f64, caption: &'static str, first: bool) -> Self {
        Self { name, clip: Clip::new(file, 0.0..seconds), caption, first }
    }
}

impl Scene for Shot {
    fn name(&self) -> &'static str {
        self.name
    }

    // 겹치는 시간만큼 줄여서, 장면이 화면에 있는 동안 영상이 끝까지 이어지게 한다
    fn duration(&self) -> Duration<'_> {
        let seconds = self.clip.seconds() as f32;
        Duration::Seconds(if self.first { seconds } else { seconds - FADE })
    }

    fn overlap(&self) -> Overlap {
        if self.first { Overlap::None } else { Overlap::Previous(FADE) }
    }

    fn render_frame<'a>(&'a self, mut frame: Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        let picture = self.clip.image(&frame, ctx).map(|image| {
            fframes::svgr!(<image href={image.href()} x="0" y="0" width="1280" height="720" />)
        });
        let font = FontQuery { family: FONT, size: 24, weight: 600, ..Default::default() };
        let text_width = frame.text_width(ctx, font, self.caption).unwrap_or(self.caption.len() * 13);
        let width = text_width + 52;

        fframes::svgr!(
            <g opacity={frame.animate(fframes::timeline!(
                at 0.0 => 0.4, animate 0.0 => 1.0, Easing::EaseInOut,
            ))}>
                {picture}
                <g
                    opacity={frame.animate(fframes::timeline!(
                        at 0.35 => 0.75, animate 0.0 => 1.0, Easing::EaseOut,
                    ))}
                    transform={frame.animate(fframes::timeline!(
                        at 0.35, animate Transform::translate(0, 18) => Transform::translate(0, 0),
                            Easing::Spring { mass: 1.0, stiffness: 190.0, damping: 22.0 },
                    ))}
                >
                    <rect x="40" y="622" width={width} height="58" rx="29" fill={INK} fill-opacity="0.82" stroke="#ffffff" stroke-opacity="0.16" />
                    <text x="66" y="659" font-family={FONT} font-size="24" font-weight="600" fill={PAPER}>{self.caption}</text>
                </g>
            </g>
        )
    }
}

/// 마지막 카드: 이름과 주소
#[derive(Debug)]
struct Outro;

impl Scene for Outro {
    fn name(&self) -> &'static str {
        "Outro"
    }

    fn duration(&self) -> Duration<'_> {
        Duration::Seconds(OUTRO_SECONDS)
    }

    fn overlap(&self) -> Overlap {
        Overlap::Previous(FADE)
    }

    fn render_frame<'a>(&'a self, frame: Frame, _ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        fframes::svgr!(
            <g opacity={frame.animate(fframes::timeline!(
                at 0.0 => 0.4, animate 0.0 => 1.0, Easing::EaseInOut,
            ))} font-family={FONT} text-anchor="middle">
                <rect width="1280" height="720" fill={INK} />
                <g transform={frame.animate(fframes::timeline!(
                    at 0.25, animate Transform::translate(0, 28) => Transform::translate(0, 0),
                        Easing::Spring { mass: 1.0, stiffness: 170.0, damping: 20.0 },
                ))}>
                    <text x="640" y="350" font-size="76" font-weight="700" letter-spacing="-2" fill={PAPER}>"tobiGlass"</text>
                </g>
                <g
                    opacity={frame.animate(fframes::timeline!(
                        at 0.45 => 0.85, animate 0.0 => 1.0, Easing::EaseOut,
                    ))}
                    transform={frame.animate(fframes::timeline!(
                        at 0.45, animate Transform::translate(0, 20) => Transform::translate(0, 0),
                            Easing::Spring { mass: 1.0, stiffness: 170.0, damping: 20.0 },
                    ))}
                >
                    <text x="640" y="410" font-size="30" font-weight="500" fill={PAPER}>"tobilife.github.io/tobiglass"</text>
                    <text x="640" y="456" font-size="22" font-weight="500" fill={MUTED}>"MIT · no runtime dependencies"</text>
                </g>
            </g>
        )
    }
}

#[derive(Debug)]
struct Tour {
    shots: [Shot; 4],
    outro: Outro,
}

impl Video for Tour {
    const FPS: usize = FPS;
    const WIDTH: usize = WIDTH;
    const HEIGHT: usize = HEIGHT;
    const BACKGROUND_COLOR: Color = Color::BLACK;

    fn duration(&self) -> Duration<'_> {
        Duration::Auto
    }

    fn audio(&self) -> AudioMap<'_> {
        AudioMap::none()
    }

    fn define_scenes(&self) -> Scenes<'_> {
        let mut scenes: Vec<&dyn Scene> = self.shots.iter().map(|shot| shot as &dyn Scene).collect();
        scenes.push(&self.outro);
        Scenes::from(scenes)
    }

    fn render_frame<'a>(&'a self, frame: Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        fframes::svgr!(
            <svg xmlns="http://www.w3.org/2000/svg" width={WIDTH} height={HEIGHT} viewBox="0 0 1280 720">
                <rect width="1280" height="720" fill={INK} />
                {ctx.render_scenes(&frame)}
            </svg>
        )
    }
}

fn main() -> ExitCode {
    let folder = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("media");
    let directory = MediaDirectory::read_folder(folder).expect("scripts/tour/media: run capture.mjs first");
    let media = directory.process_media_source().expect("media");

    // 설명은 사실만: 컴포넌트 28개(tobiglass/react/<name>), 템플릿 296개(templates/)
    let tour = Tour {
        shots: [
            Shot::new("Hero", "hero.mp4", HERO_SECONDS, "Liquid glass for React and plain HTML", true),
            Shot::new("Lens", "lens.mp4", LENS_SECONDS, "The lens bends the live page behind it", false),
            Shot::new("Components", "components.mp4", COMPONENTS_SECONDS, "28 React components, one import each", false),
            Shot::new("Templates", "templates.mp4", TEMPLATES_SECONDS, "296 copy-ready pages", false),
        ],
        outro: Outro,
    };

    cli::new(
        &tour,
        RenderOptions {
            media: Some(&media),
            load_system_fonts: true,
            default_font: FONT,
            video_encoder_options: EncoderOptions {
                preferred_encoder: Some("libx264"),
                codec_params: Some(&[("crf", "16"), ("preset", "slow"), ("tune", "animation")]),
                ..Default::default()
            },
            ..Default::default()
        },
    )
    .default_output("tour.mp4")
    .run()
}
