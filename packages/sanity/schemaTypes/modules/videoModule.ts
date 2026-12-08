// packages/sanity/schemaTypes/modules/videoModule.ts

import { PlayIcon } from '@sanity/icons/Play';
import { defineType } from 'sanity';
import { ValidationMessagesInput } from '../components/ValidationMessagesInput';
import { createColorField } from '../factories';
import { applyRequired, requireWhen } from '../utils/validation';

interface VideoItem {
  poster?: {
    asset?: {
      _ref?: string;
    };
  };
}

interface LayoutRequirements {
  minWidth: number;
  minHeight: number;
  label: string;
}

// Poster image requirements (3x display size for high-res derivatives)
// Source images at 3x allow Sanity to generate crisp 1x, 1.5x, 2x, 3x variants
// Single video: 5640×3180 (landscape hero, ~16:9)
// Two videos: 2820×2820 (square side-by-side, 1:1)
// Three videos (desktop): 1860×3000 (vertical stack, ~3:5)
// Three videos (mobile): 720×560 (landscape, 9:7)
//
// Video specs (same for all layouts):
// - Resolution: 3840×2160 (4K)
// - Codec: H.264 or H.265
// - Bitrate: 25-50 Mbps
// - Format: MP4
const LAYOUT_REQUIREMENTS: Record<number, LayoutRequirements> = {
  1: { minWidth: 3840, minHeight: 2160, label: '1 video' },
  2: { minWidth: 1880, minHeight: 1880, label: '2 videos' },
  3: { minWidth: 1200, minHeight: 2000, label: '3 videos' },
};

const MOBILE_LANDSCAPE_REQUIREMENTS = {
  minWidth: 720,
  minHeight: 560,
  label: 'mobile videos',
};

const DIMENSION_REGEX = /-(\d+)x(\d+)-/;

function extractDimensions(ref: string): { width: number; height: number } | null {
  const match = ref.match(DIMENSION_REGEX);
  if (!match) return null;
  return {
    width: Number(match[1]),
    height: Number(match[2]),
  };
}

function validateVideoPoster(video: VideoItem, requirements: LayoutRequirements): string | true {
  const ref = video?.poster?.asset?._ref;

  if (!ref) {
    return requireWhen(true, 'Add a poster image for this video.');
  }

  const dimensions = extractDimensions(ref);

  if (!dimensions) {
    return 'Check image poster dimensions';
  }

  const { width, height } = dimensions;
  const { minWidth, minHeight, label } = requirements;

  if (width < minWidth || height < minHeight) {
    return `Poster image is ${width} × ${height} px, below the ${minWidth} × ${minHeight} px minimum for ${label}.`;
  }

  return true;
}

// With more than one video, say which one the message is about.
function labelVideoError(result: string | true, index: number, total: number, noun = 'Video') {
  return result === true || total < 2 ? result : `${noun} ${index + 1}: ${result}`;
}

export const videoModule = defineType({
  name: 'videoModule',
  title: 'Video Module',
  type: 'object',
  icon: PlayIcon,

  fields: [
    {
      name: 'videos',
      title: 'Videos',
      type: 'array',
      description:
        'Add 1-3 videos. Videos should be high-resolution. Minimum dimensions depend on layout. 1 video requires 3840 × 2160 px, 2 videos require 1880 × 1880 px each, 3 videos require 1200 × 2000 px each. Videos should be 4K, H.264/H.265, MP4 format.',
      of: [{ type: 'videoItem' }],
      components: { input: ValidationMessagesInput },
      validation: (Rule) =>
        applyRequired(Rule, true, 'Add at least one video.')
          .min(1)
          .max(3)
          .custom((videos: Array<VideoItem & { _key?: string }>) => {
            if (!Array.isArray(videos)) return true;

            const requirements = LAYOUT_REQUIREMENTS[videos.length];
            if (!requirements) return true;

            const errors: Array<{ message: string; path?: Array<{ _key: string } | string> }> = [];
            for (const [index, video] of videos.entries()) {
              const result = validateVideoPoster(video, requirements);
              if (result === true) continue;
              const message = String(labelVideoError(result, index, videos.length));
              // One message on the list, and one on the poster field itself.
              if (errors.length === 0) errors.push({ message });
              if (video._key) errors.push({ message, path: [{ _key: video._key }, 'poster'] });
            }

            return errors.length > 0 ? (errors as any) : true;
          }),
    },
    {
      name: 'mobileVideos',
      title: 'Mobile Videos',
      type: 'array',
      description:
        'Add 3 landscape-oriented videos for mobile display, 720 × 560 px (9:7 ratio). Poster images should be 720 × 560 px. Videos should be 4K, H.264/H.265, MP4 format.',
      of: [{ type: 'videoItem' }],
      hidden: ({ parent }: any) => {
        const videoCount = parent?.videos?.length;
        return videoCount !== 3;
      },
      validation: (Rule) =>
        Rule.custom((mobileVideos: VideoItem[], context) => {
          const parent = context.parent as any;
          const desktopVideoCount = parent?.videos?.length;

          // Only validate if we have exactly 3 desktop videos AND mobile videos are provided
          if (desktopVideoCount !== 3) return true;
          if (!mobileVideos || mobileVideos.length === 0) return true;

          // If mobile videos are provided, must be exactly 3
          if (mobileVideos.length !== 3) {
            return requireWhen(true, 'If providing mobile videos, must include all 3');
          }

          // Validate each mobile video poster
          for (const [index, video] of mobileVideos.entries()) {
            const result = validateVideoPoster(video, MOBILE_LANDSCAPE_REQUIREMENTS);
            if (result !== true) {
              return labelVideoError(result, index, mobileVideos.length, 'Mobile video');
            }
          }

          return true;
        }),
    },
    createColorField({
      name: 'backgroundColor',
      title: 'Background Color',
      required: false,
    }),
  ],

  preview: {
    select: {
      videos: 'videos',
    },
    prepare({ videos }: any) {
      const videoCount = videos?.length || 0;
      let subtitle = 'Video Module';

      if (videoCount === 1) {
        subtitle = '1 Horizontal Video';
      } else if (videoCount === 2) {
        subtitle = '2 Square Videos';
      } else if (videoCount === 3) {
        subtitle = '3 Vertical Videos';
      }

      return {
        title: 'Video Module',
        subtitle,
      };
    },
  },
});
