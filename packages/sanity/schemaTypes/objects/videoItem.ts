import { PlayIcon } from '@sanity/icons/Play';
import { defineType } from 'sanity';
import { ValidationMessagesInput } from '../components/ValidationMessagesInput';

export const videoItem = defineType({
  name: 'videoItem',
  title: 'Video',
  type: 'object',
  icon: PlayIcon,
  fields: [
    {
      name: 'title',
      title: 'Video Title',
      type: 'string',
      validation: (Rule) => Rule.required(),
    },
    {
      name: 'poster',
      title: 'Poster Image',
      type: 'image',
      description:
        'Add a poster image. Minimum dimensions depend on layout. 1 video requires 3840 × 2160 px, 2 videos require 1880 × 1880 px each, 3 videos require 1200 × 2000 px each.',
      options: { hotspot: true },
      fields: [
        {
          name: 'alt',
          title: 'Alt Text',
          type: 'string',
          // validation: (Rule) => Rule.required(),
        },
      ],
      components: { input: ValidationMessagesInput },
      validation: (Rule) => Rule.required().error('Add a poster image for this video.'),
    },
    {
      name: 'video',
      title: 'Video File',
      type: 'mux.video',
      validation: (Rule) => Rule.required(),
    },
  ],
  preview: {
    select: {
      title: 'title',
      media: 'poster',
    },
  },
});
